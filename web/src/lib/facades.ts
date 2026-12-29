/** Detalle de fachadas: rejas, balcones, persianas, alféizares, puertas y portones.
 *  Todo es aproximado (no es dato). Lo menudo va en celdas pequeñas y solo se dibuja de cerca. */
import * as THREE from 'three';
import { merge } from './geo';
import { pulir } from './realismo';
import { byTile } from './tiles';

const CELL = 60, RANGE = 110; // m

function grille() {
  const g = merge(), iron = '#24262a';
  for (let i = 0; i < 6; i++) g.quad(iron, 0.028, 1.4, [-0.55 + i * 0.22, 0, 0.17]);
  for (const y of [-0.7, -0.25, 0.25, 0.7]) {
    g.quad(iron, 1.13, 0.028, [0, y, 0.17]);
    if (Math.abs(y) > 0.5) for (const x of [-0.55, 0.55]) g.quad(iron, 0.17, 0.03, [x, y, 0.085], [0, Math.PI / 2, 0]);
  }
  return g.done();
}

/** Origen en el suelo del balcón, pegado a la pared. */
function balcony() {
  const g = merge(), iron = '#24262a', W = 1.7, D = 0.5;
  g.box('#cfc7b8', [W, 0.11, D], [0, -0.055, D / 2]);
  for (let i = 0; i <= 10; i++) g.quad(iron, 0.026, 0.95, [-W / 2 + 0.03 + i * (W - 0.06) / 10, 0.47, D - 0.03]);
  for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) {
    for (const z of [0.1, 0.27]) g.quad(iron, 0.026, 0.95, [x, 0.47, z], [0, Math.PI / 2, 0]);
    g.box(iron, [0.035, 0.035, D], [x, 0.95, D / 2]);
  }
  g.box(iron, [W, 0.045, 0.045], [0, 0.95, D - 0.03]);
  return g.done();
}

/** Persiana enrollable: cuelga del origen y mide 1 m; se estira según lo bajada que esté. */
function blind() {
  const g = merge();
  for (let i = 0; i < 8; i++) g.quad(i % 2 ? '#d8d8d8' : '#ffffff', 1, 0.125, [0, -0.0625 - i * 0.125, 0]);
  return g.done();
}

/** Puerta de 1 × 1 con cuarterones y tirador. */
function door() {
  const g = merge();
  g.quad('#ffffff', 1, 1, [0, 0, 0]);
  for (const x of [-0.23, 0.23])
    for (const [y, h] of [[0.26, 0.34], [-0.2, 0.46]]) g.quad('#b4b4b4', 0.32, h, [x, y, 0.004]);
  g.quad('#6a6a6a', 0.02, 1, [0, 0, 0.006]);
  g.quad('#e9d28c', 0.05, 0.03, [0.09, -0.02, 0.012]);
  return g.done();
}

/** Portón de cochera de 1 × 1, con lamas. */
function gate() {
  const g = merge();
  g.quad('#ffffff', 1, 1, [0, 0, 0]);
  for (let i = 1; i < 9; i++) g.quad('#8a8a8a', 0.96, 0.012, [0, -0.5 + i / 9, 0.004]);
  g.quad('#555555', 0.012, 1, [0, 0, 0.006]);
  return g.done();
}

export const DOORS = ['#5a3823', '#6e4527', '#2f4a38', '#27405c', '#6b2b25', '#2c2c2e', '#8a5a33'];
export const BLINDS = ['#e9e5da', '#3f6b4a', '#7a5230', '#b9b6ae', '#d8c9a4'];
export const FRAMES = ['#e6e0d4', '#e6e0d4', '#7a5433', '#4a4f55', '#3e6248'];
export const GATES = ['#6e4527', '#4a4f55', '#2f4a38', '#8a2f28', '#c9c4b8'];

type Kind = 'grille' | 'balcony' | 'blind' | 'sill' | 'door' | 'gate';
const FAR: Kind[] = ['door', 'gate']; // se ven también de lejos
type Item = { m: THREE.Matrix4; c: THREE.Color };

export function facadeDetail() {
  const lists = () => ({ grille: [], balcony: [], blind: [], sill: [], door: [], gate: [] }) as Record<Kind, Item[]>;
  const cells = new Map<string, Record<Kind, Item[]>>();
  const far = byTile(lists);
  const o = new THREE.Object3D();

  /** En (e, y, n) de una pared con normal (nx, ny), separado `off` metros. */
  function add(kind: Kind, e: number, y: number, n: number, nx: number, ny: number,
    off: number, w = 1, h = 1, color = '#ffffff') {
    o.position.set(e + nx * off, y, -(n + ny * off));
    o.rotation.y = Math.atan2(nx, -ny);
    o.scale.set(w, h, 1);
    o.updateMatrix();
    let l: Record<Kind, Item[]>;
    if (FAR.includes(kind)) l = far.at(e, n);
    else {
      const k = `${Math.floor(e / CELL)},${Math.floor(n / CELL)}`;
      l = cells.get(k) ?? cells.set(k, lists()).get(k)!;
    }
    l[kind].push({ m: o.matrix.clone(), c: new THREE.Color(color) });
  }

  function build() {
    const sill = merge();
    sill.box('#cfc7b8', [1.25, 0.07, 0.13], [0, 0, 0.065]);
    const geos: Record<Kind, THREE.BufferGeometry> =
      { grille: grille(), balcony: balcony(), blind: blind(), sill: sill.done(), door: door(), gate: gate() };
    const mat = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const metal = pulir(mat(), 'metal'), mats: Record<Kind, THREE.Material> = {
      grille: metal, gate: metal, balcony: pulir(mat(), 'oscuro'), blind: pulir(mat(), 'plastico'), sill: mat(), door: pulir(mat(), 'barniz') };
    const group = new THREE.Group();
    const meshes = (l: Record<Kind, Item[]>) => {
      const g = new THREE.Group();
      for (const [kind, items] of Object.entries(l) as [Kind, Item[]][]) {
        if (!items.length) continue;
        const im = new THREE.InstancedMesh(geos[kind], mats[kind], items.length);
        items.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, it.c); });
        im.computeBoundingSphere();
        g.add(im);
      }
      group.add(g);
      return g;
    };
    for (const l of far.all()) meshes(l);
    const near = [...cells].map(([k, l]) => {
      const [x, y] = k.split(',').map(Number);
      return { e: (x + 0.5) * CELL, n: (y + 0.5) * CELL, g: meshes(l) };
    });
    /** Enseña el detalle menudo solo alrededor del paseante (nunca desde el aire). */
    function update(e: number, n: number, aerial: boolean) {
      for (const c of near) c.g.visible = !aerial && Math.hypot(c.e - e, c.n - n) < RANGE;
    }
    return { group, update };
  }
  return { add, build };
}
