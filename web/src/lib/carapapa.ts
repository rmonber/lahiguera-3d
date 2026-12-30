/** Bar Los Cazadores («Carapapa»), Cruz del Pozuelo, 31, con la nave blanca del 29 y el arranque del solar de la derecha.
 *  Mandan las capturas que pasó el mantenedor (octubre de 2026); la nave sale de la foto de fachada del Catastro (2022).
 *  Medidas a ojo. El bar no tiene rótulo en las fotos, así que aquí tampoco.
 *  Dos sistemas de coordenadas: el de la pared de la casa y el de la línea de la calle, que va en diagonal por delante. */
import * as THREE from 'three';
import { aparejo, azar, baranda, cerrar, enMetros, lienzo, marco, material, pared, placa, reja, unico, type Piezas, type Rect } from './fachada';
import { merge, type V } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';
import { balcon, chapa, costado, tira } from './taller';

type P = [number, number];
const CAL = '#eceae5', ROJO = '#c9252b', GRANA = '#8f3a2c', NEGRO = '#1f2124', MADERA = '#a5682f', ACERO = '#a9adb0';
// Linde de la parcela con la calle (Catastro).
const F0: P = [468.32, -204.73], F1: P = [478.16, -208.72], N0: P = [460.1, -201.65];
const LF = Math.hypot(F1[0] - F0[0], F1[1] - F0[1]), UX = (F1[0] - F0[0]) / LF, UY = (F1[1] - F0[1]) / LF;
/** Un punto de la línea de la calle: metros desde su izquierda y hacia la calzada. */
const calle = (s: number, z = 0): P => [F0[0] + UX * s + UY * z, F0[1] + UY * s - UX * z];
/** Pilares de ladrillo de la calle. */
const PILARES: P[] = [[0, 0.36], [0.7, 1.16], [4.7, 5.2], [6.43, 6.93], [7.95, 8.45], [9.95, 10.55]];
const FAROL: P = [10.4, 1.9], PISO = 3.35;

const ladrillo = unico(() => material(aparejo([158, 84, 66], '#9a8b7e', 14)));
const pardo = unico(() => material(aparejo([150, 112, 90], '#94867a', 12)));
const vidrio = unico(() => pulir(new THREE.MeshLambertMaterial({ color: '#262c31', emissive: '#ffc37a', emissiveIntensity: 0 }), 'oscuro'));
const bombilla = unico(() => new THREE.MeshLambertMaterial({ color: '#d9d6cb', emissive: '#ffc778', emissiveIntensity: 0 }));
const techos = unico(() => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7d8088' })); // techos blancos: ver taller.ts
const lona = unico(() => new THREE.MeshLambertMaterial({ color: '#c23a34', side: THREE.DoubleSide }));
const loseta = unico(() => material(lienzo(128, 128, (c) => {
  c.fillStyle = '#8f8372'; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) { c.fillStyle = ['#c2b299', '#cabaa1', '#b9a98f'][Math.floor(azar(i + 60) * 3)]; c.fillRect((i % 3) * 42.7 + 1, Math.floor(i / 3) * 42.7 + 1, 40.7, 40.7); }
})));
const terrazo = unico(() => material(lienzo(256, 256, (c) => {
  c.fillStyle = '#8c8171'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { c.fillStyle = ['#a99c88', '#756b5d', '#9b8e7b'][i % 3]; c.fillRect(azar(i) * 256, azar(i + 4000) * 256, 4, 4); }
  c.strokeStyle = 'rgba(60,52,44,.5)'; c.lineWidth = 2; for (const q of [1, 128]) { c.strokeRect(q, -9, 128, 300); c.strokeRect(-9, q, 300, 128); }
})));

/** Superficie de nx por nz cuadros; `f` da el punto para i, k entre 0 y 1. */
function malla(nx: number, nz: number, f: (i: number, k: number) => V) {
  const g = new THREE.PlaneGeometry(1, 1, nx, nz).rotateX(-Math.PI / 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i) + 0.5, p.getZ(i) + 0.5));
  g.computeVertexNormals();
  return g;
}
/** Arco rebajado o de medio punto, con el suelo recto. */
const boca = (S: typeof THREE.Shape | typeof THREE.Path, [x0, x1]: P, y0: number, y1: number, alto: number) => {
  const s = new S();
  s.moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1);
  s.absellipse((x0 + x1) / 2, y1, (x1 - x0) / 2, alto, 0, Math.PI, false);
  s.lineTo(x0, y0);
  return s;
};

// ---------- mesas y sillas
/** Coloca piezas alrededor de un punto, giradas. */
const girado = ([x, y, z]: V, giro: number) => (dx: number, dy: number, dz: number): V =>
  [x + dx * Math.cos(giro) + dz * Math.sin(giro), y + dy, z - dx * Math.sin(giro) + dz * Math.cos(giro)];
function silla(m: Piezas, p: V, giro: number, patas = 4, color = ROJO) {
  const q = girado(p, giro);
  m.box(color, [0.46, 0.035, 0.42], q(0, 0.44, 0), [0, giro, 0]);
  m.box(color, [0.45, 0.4, 0.03], q(0, 0.65, -0.23), [0, giro, 0]);
  for (const s of [-1, 1]) m.box(color, [0.05, 0.035, 0.42], q(s * 0.25, 0.65, -0.02), [0, giro, 0]);
  for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]].slice(0, patas)) m.rod(ACERO, q(a * 0.2, 0.44, b * 0.17), q(a * 0.25, 0, b * 0.24), 0.013, 4);
}
function mesa(m: Piezas, p: V, giro = 0) {
  const q = girado(p, giro);
  m.box('#e6e8ea', [0.74, 0.03, 0.74], q(0, 0.73, 0), [0, giro, 0]);
  for (const a of [-0.33, 0.33]) for (const b of [-0.33, 0.33]) m.box('#dcdfe2', [0.035, 0.72, 0.035], q(a, 0.36, b), [0, giro, 0]);
}
/** Sillas apiladas: cada una, un poco más arriba y más adelante. */
function pila(m: Piezas, [x, y, z]: V, giro: number, n: number) {
  for (let i = 0; i < n; i++) silla(m, girado([x, y + i * 0.092, z], giro)(0, 0, i * 0.014), giro, i ? 2 : 4, i % 2 ? ROJO : '#94181f');
}

// ---------- la casa
const ARCOS: [P, number, number][] = [[[0.27, 3.18], 5.2, 0.72], [[3.58, 5.15], 5.33, 0.7], [[5.51, 9.8], 5.15, 0.77]];

const casa: Fachada = {
  at: [473.93, -203.45], tono: CAL, libre: 14, despejado: 6,
  top: (height) => height(471.2, -203.2) + 6.55,
  obstaculos: [tira(calle(0), calle(1.16)), tira(calle(4.7), calle(6.93)), tira(calle(7.95), calle(10.55)), tira(F1, [479, -204.45]),
    tira(calle(10.55), calle(15)), tira(calle(5.95, 2.95), calle(8.15, 2.95), 0.35), tira(calle(1.9, 2.95), calle(2.6, 2.95), 0.35), tira(calle(12, 2.95), calle(12.7, 2.95), 0.35),
    tira(calle(FAROL[0] - 0.12, FAROL[1]), calle(FAROL[0] + 0.12, FAROL[1]), 0.12)],
  bombillas: [calle(...FAROL)],
  night(k) { vidrio().emissiveIntensity = k * 0.75; bombilla().emissiveIntensity = k * 1.8; techos().emissiveIntensity = 0.75 * (1 - k); },
  build(w) {
    const { L, B, T, group, put, suelo, loc, luz } = marco(w, 2.2);
    const mate = merge(), brillo = merge(), azul = merge(), puerta: Rect = [0.93, 3.47, -0.02, 2.69], F = 1.6;
    const p0 = loc(...F0), p1 = loc(...F1), linde = (x: number) => p0.z + ((x - p0.x) * (p1.z - p0.z)) / (p1.x - p0.x);

    // Pared con los tres arcos, de canto rojo, y la puerta del bar.
    const s = new THREE.Shape().moveTo(0, B).lineTo(L, B).lineTo(L, T).lineTo(0, T).closePath();
    for (const [x, y, h] of ARCOS) {
      s.holes.push(boca(THREE.Path, x, PISO, y, h) as THREE.Path);
      const [a, b] = x, m = (a + b) / 2, r = (b - a) / 2, canto = new THREE.Shape().moveTo(b, y);
      canto.absellipse(m, y, r, h, 0, Math.PI, false).lineTo(a + 0.05, y).absellipse(m, y, r - 0.05, h - 0.05, Math.PI, 0, true).lineTo(b, y);
      mate.add(new THREE.ExtrudeGeometry(canto, { depth: 0.31, bevelEnabled: false, curveSegments: 14 }), GRANA, [0, 0, -0.302]);
    }
    s.holes.push(new THREE.Path().moveTo(puerta[0], puerta[2]).lineTo(puerta[1], puerta[2]).lineTo(puerta[1], puerta[3]).lineTo(puerta[0], puerta[3]).closePath());
    mate.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }), CAL, [0, 0, -0.3]);

    // Fondo de la terraza: ventanas enrejadas, puerta de arco, zócalo de azulejo, apliques y aire acondicionado.
    const V1: Rect = [1.6, 2.6, 3.9, 5.15], V2: Rect = [6, 7.7, 3.85, 5.2], z = -F;
    mate.quad('#e4e1da', L, T - PISO, [L / 2, (T + PISO) / 2, z]);
    for (const [x, q] of [[0.004, 1], [L - 0.004, -1]]) mate.quad('#dedbd3', F, T - PISO, [x, (T + PISO) / 2, z / 2], [0, (q * Math.PI) / 2, 0]);
    mate.quad('#9a7a62', L - 0.04, F - 0.04, [L / 2, PISO - 0.01, z / 2], [-Math.PI / 2, 0, 0]);
    const cielo = merge();
    cielo.quad('#efeeea', L - 0.04, F - 0.04, [L / 2, T - 0.35, z / 2], [Math.PI / 2, 0, 0]);
    for (const [x0, x1] of [[0, 3.8], [4.9, L]]) azul.quad('#ffffff', x1 - x0, 0.9, [(x0 + x1) / 2, PISO + 0.45, z + 0.012]);
    for (const x of [3.38, 5.33]) azul.box('#ffffff', [0.42, 0.9, 0.32], [x, PISO + 0.45, -0.15]);
    for (const v of [V1, V2]) {
      const [x0, x1, y0, y1] = v, m = (x0 + x1) / 2;
      mate.box('#3b241c', [x1 - x0, y1 - y0, 0.02], [m, (y0 + y1) / 2, z + 0.02]);
      const g = merge();
      reja(g, [x0 - 0.06, x1 + 0.06, y0 - 0.06, y1 + 0.06], 0.14);
      brillo.add(g.done().translate(0, 0, z), NEGRO);
      for (const q of [-1, 1]) brillo.box(NEGRO, [(x1 - x0) / 2 + 0.06, 0.02, 0.02], [m + (q * (x1 - x0)) / 4, y1 + 0.14, z + 0.14], [0, 0, -q * 0.2]);
    }
    const arco = boca(THREE.Shape, [3.85, 4.85], PISO, 4.95, 0.5) as THREE.Shape;
    mate.add(new THREE.ShapeGeometry(arco, 10), MADERA, [0, 0, z + 0.02]);
    brillo.add(new THREE.CircleGeometry(0.42, 12, 0, Math.PI), '#23282c', [4.35, 4.97, z + 0.03]);
    for (const x of [3.86, 4.35, 4.84]) mate.box('#7c4a1f', [0.035, 1.6, 0.02], [x, PISO + 0.8, z + 0.03]);
    for (const x of [3.24, 5.38, 7.95]) { mate.box('#b9ad93', [0.14, 0.26, 0.12], [x, 4.95, z + 0.1]); mate.box('#6b6456', [0.18, 0.04, 0.16], [x, 5.1, z + 0.1]); }
    mate.box('#d9d8d2', [0.8, 0.55, 0.3], [8.75, 5.4, z + 0.17]);
    brillo.add(new THREE.CylinderGeometry(0.2, 0.2, 0.01, 14).rotateX(Math.PI / 2), '#4b4f52', [8.65, 5.4, z + 0.325]);

    // Barandillas y rellano de la escalera, que baja hacia la derecha por delante de la casa.
    for (const [x] of [ARCOS[0], ARCOS[2]]) balcon(brillo, [x[0], PISO, -0.12], [x[1], PISO, -0.12]);
    const r0 = 3.5, r1 = 5.4, fuera = 1.08, fin = 9.35, pie = suelo(fin, 0.6) + 0.1, n = 16;
    brillo.box(NEGRO, [r1 - r0, 0.1, fuera], [(r0 + r1) / 2, PISO - 0.06, fuera / 2]);
    balcon(brillo, [r0, PISO, fuera - 0.03], [r1, PISO, fuera - 0.03]);
    balcon(brillo, [r0, PISO, 0.02], [r0, PISO, fuera - 0.03]);
    for (let i = 1; i < n; i++) {
      const k = i / n, x = r1 + (fin - r1) * k, y = PISO + (pie - PISO) * k;
      mate.box('#d8d3c7', [0.29, 0.045, 0.9], [x, y, 0.58]);
      for (const q of [0.12, 1.05]) brillo.box(NEGRO, [0.018, 0.92, 0.018], [x, y + 0.46, q]);
    }
    for (const q of [0.12, 1.05]) {
      brillo.rod(NEGRO, [r1, PISO - 0.08, q], [fin, pie - 0.08, q], 0.06, 4);
      brillo.rod(NEGRO, [r1, PISO + 0.92, q], [fin, pie + 0.92, q], 0.024, 4);
    }

    // Puerta de madera y cristal, entre las hojas negras del portón, abiertas.
    put(placa(puerta, -0.17), vidrio(), false);
    luz(2.2, 2.2, 0.7, '#ffcf96', 0.7);
    for (const x of [0.97, 1.42, 2.2, 2.27, 3.05, 3.43]) mate.box(MADERA, [0.08, puerta[3], 0.07], [x, puerta[3] / 2, -0.13]);
    for (const y of [0.04, 0.88, 2.19, 2.65]) mate.box(MADERA, [2.54, 0.09, 0.07], [2.2, y, -0.13]);
    mate.box('#8f5726', [2.5, 0.8, 0.04], [2.2, 0.44, -0.145]);
    mate.box('#e8e2d6', [0.28, 0.2, 0.01], [1.95, 1.6, -0.15]);
    brillo.box(NEGRO, [0.88, 2.9, 0.05], [3.95, 1.46, 0.05]);
    brillo.box(NEGRO, [0.82, 2.9, 0.05], [0.62, 1.46, 0.37], [0, 0.95, 0]);
    brillo.box(NEGRO, [4.4, 0.09, 0.1], [2.2, 2.98, 0.06]);
    mate.box('#b58d72', [L - 4.42, 1.2 - B, 0.02], [(L + 4.42) / 2, (1.2 + B) / 2, 0.01]);
    mate.box('#b3262c', [0.3, 0.34, 0.02], [4.75, 2, 0.02]);
    brillo.add(new THREE.TorusGeometry(0.21, 0.035, 5, 14), '#c9b03a', [4.85, 1.05, 0.08]); // la manguera

    // Porche de teja curva, con sus vigas y el canalón pardo.
    const ancho = 5.35, borde = (x: number) => linde(x) + 0.28, bajo = suelo(2.5, linde(2.5)) + 2.98, alto = PISO - 0.2;
    const tejado = (x: number, k: number): V => [x, alto + (bajo - alto) * k, borde(x) * k];
    put(malla(1, 1, (i, k) => tejado(ancho * i, k)), new THREE.MeshLambertMaterial({ color: '#a5552f' }));
    cielo.add(malla(1, 1, (i, k) => { const v = tejado(ancho * (1 - i), k); return [v[0], v[1] - 0.05, v[2]]; }), '#ddd9d0');
    for (let i = 0, q = Math.round(ancho / 0.215); i < q; i++) {
      const x = 0.11 + i * 0.215, [a, b] = [tejado(x, 0), tejado(x, 1.01)];
      mate.rod(['#c8783c', '#b9622f', '#d08a48', '#a9552c'][Math.floor(azar(i + 9) * 4)], a, b, 0.085, 6);
    }
    const [c0, c1] = [tejado(-0.05, 1), tejado(ancho, 1)];
    brillo.rod('#6f4230', [c0[0], c0[1] - 0.07, c0[2] + 0.04], [c1[0], c1[1] - 0.07, c1[2] + 0.04], 0.065, 6);
    for (const x of [0.2, 1.7, 3.2, 4.95]) { const [a, b] = [tejado(x, 0), tejado(x, 0.93)]; brillo.rod(NEGRO, [a[0], a[1] - 0.12, a[2]], [b[0], b[1] - 0.12, b[2]], 0.05, 4); }
    brillo.box(NEGRO, [0.09, alto, 0.09], [4.45, alto / 2 - 0.05, 0.6]);

    // Toldo rojo corredero, con el bastidor blanco: tela en ondas y faldón.
    const t0 = 5.45, t1 = 10.25, atras = 1.3, hy = (k: number) => alto - 0.35 + (bajo - 0.08 - alto + 0.35) * k;
    const tela = (i: number, k: number): V => { const x = t0 + (t1 - t0) * i; return [x, hy(k) - 0.16 * Math.abs(Math.sin(i * Math.PI * 7)), atras + (linde(x) - atras) * k]; };
    put(malla(42, 1, tela), lona());
    const onda = (i: number) => 0.3 + 0.05 * Math.abs(Math.sin(i * Math.PI * 14));
    put(malla(42, 1, (i, k) => { const v = tela(i, 1); return [v[0], hy(1) - k * onda(i), v[2] + 0.02]; }), lona());
    put(malla(16, 1, (i, k) => [t1, hy(i) - k * onda(i), atras + (linde(t1) - atras) * i]), lona());
    const bastidor = (a: V, b: V) => mate.rod('#eeeeec', a, b, 0.055, 4);
    for (const k of [0, 1]) bastidor([t0, hy(k) + 0.05, atras + (linde(t0) - atras) * k], [t1, hy(k) + 0.05, atras + (linde(t1) - atras) * k]);
    for (const x of [t0, t1]) bastidor([x, hy(0) + 0.05, atras], [x, hy(1) + 0.05, linde(x)]);
    for (const x of [8.95, t1 - 0.03]) mate.box('#eeeeec', [0.08, hy(1) - suelo(x, linde(x)) + 0.1, 0.08], [x, (hy(1) + suelo(x, linde(x))) / 2, linde(x) - 0.26]);

    // Cornisa, tejas del alero, tubo de la chimenea y antenas.
    mate.box(GRANA, [L, 0.12, 0.1], [L / 2, T - 0.26, 0.05]);
    mate.box('#a5472f', [L, 0.2, 0.2], [L / 2, T - 0.1, 0.1]);
    for (let i = 0, q = Math.round(L / 0.23); i < q; i++) mate.rod(['#7d5140', '#8d5f48', '#6d493b'][i % 3], [0.115 + i * 0.23, T + 0.05, -0.1], [0.115 + i * 0.23, T + 0.03, 0.28], 0.075, 5);
    brillo.rod('#b9bfc3', [0.02, alto - 0.1, 0.13], [0.02, T + 0.62, 0.13], 0.085, 8);
    brillo.rod('#2a2c2e', [0.02, T + 0.62, 0.13], [0.02, T + 0.7, 0.13], 0.12, 8);
    for (const [y, c, g] of [[4.4, '#d9d8d3', 0.5], [5, '#cdbf9f', 0.2]] as const) {
      brillo.add(new THREE.CylinderGeometry(0.33, 0.2, 0.07, 14).rotateX(Math.PI / 2 - 0.35), c, [10.12, y, 0.42], [0, g, 0]);
      brillo.rod('#8d9296', [10.12, y, 0], [10.12, y, 0.4], 0.02, 4);
    }

    // Solería del porche y el muro viejo de la derecha, de altura desigual.
    put(enMetros(malla(16, 8, (i, k) => { const x = L * i, q = linde(x) * k; return [x, suelo(x, q) + 0.07, q]; })), terrazo(), false);
    const viejo = new THREE.Shape().moveTo(0, B - 1), perfil: P[] = [[0, 2.7], [0.7, 2.62], [1, 3.05], [1.4, 2.5], [1.9, 2.85], [2.4, 2.3], [3.1, 2.2], [4.2, 1.75]];
    for (const [d, y] of perfil) viejo.lineTo(d, y - 0.12);
    viejo.lineTo(4.2, B - 1).closePath();
    const muro = merge();
    muro.add(new THREE.ExtrudeGeometry(viejo, { depth: 0.22, bevelEnabled: false }), '#f0ddd0', [L - 0.02, 0, 0], [0, -Math.PI / 2, 0]);
    put(enMetros(muro.done()), new THREE.MeshLambertMaterial({ map: pardo().map, vertexColors: true }));

    // Mesas y sillas de dentro.
    const dentro = (x: number, q: number): V => [x, suelo(x, q) + 0.08, q];
    for (const [x, q] of [[1.5, 1.35], [4, 1.55]]) mesa(mate, dentro(x, q));
    for (const [x, q, g] of [[1.5, 1.98, Math.PI], [2.15, 1.35, -Math.PI / 2], [0.85, 1.45, Math.PI / 2], [3.3, 1.5, Math.PI / 2], [4.05, 2.2, Math.PI]]) silla(brillo, dentro(x, q), g);

    put(azul.done(), pulir(new THREE.MeshLambertMaterial({ color: '#8c9bc4' }), 'azulejo'), false);
    put(cielo.done(), techos(), false);
    cerrar(put, mate, brillo);
    const todo = new THREE.Group();
    todo.add(group, frente(w));
    return todo;
  },
};

/** Lo que da a la calle: pilares, rejas, acera, mesas, farola y la tela verde del solar. */
function frente(w: Parameters<Fachada['build']>[0]) {
  const { group, put, suelo } = marco({ ...w, a: F0, c: F1 }, 3);
  const mate = merge(), brillo = merge(), rojo = merge(), y = (s: number, z = 0) => suelo(s, z);
  const caja = (m: Piezas, color: string, x0: number, x1: number, y0: number, y1: number, d: number, z = -d / 2) => m.box(color, [x1 - x0, y1 - y0, d], [(x0 + x1) / 2, (y0 + y1) / 2, z]);
  PILARES.forEach(([a, b], i) => {
    const q = y((a + b) / 2), h = i < 3 ? 2.92 : 2.22;
    caja(rojo, '#ffffff', a, b, q - 0.5, q + h, 0.42);
    if (i > 2) caja(rojo, '#ffffff', a - 0.02, b + 0.02, q + h, q + h + 0.06, 0.46, -0.21);
  });
  for (const [a, b, h, tope] of [[0.36, 0.7, 0.95, 1.95], [5.2, 6.43, 1.05, 2.05], [8.45, 9.95, 1.05, 2.05]]) {
    const q = y((a + b) / 2);
    caja(rojo, '#ffffff', a, b, q - 0.5, q + h, 0.3, -0.2);
    baranda(brillo, [a, q + h + 0.04, -0.16], [b, q + h + 0.04, -0.16], tope - h, true);
  }
  for (const s of [1.2, 4.66]) caja(brillo, NEGRO, s - 0.025, s + 0.025, y(s) + 0.1, y(s) + 2, 0.95, -0.75); // la cancela, abierta
  brillo.rod('#6f4230', [5.27, y(5.27), 0.02], [5.27, y(5.27) + 2.9, 0.02], 0.04, 6); // bajante
  // Alarma, avisos, contador y portero automático.
  mate.box('#e9e7e4', [0.24, 0.16, 0.02], [0.18, y(0) + 2.72, 0.01]); mate.box('#c12b33', [0.24, 0.2, 0.02], [0.18, y(0) + 2.52, 0.01]);
  mate.box('#e2ddcf', [0.3, 0.34, 0.12], [0.16, y(0) + 1.4, 0.04]); mate.box('#57534a', [0.16, 0.18, 0.01], [0.16, y(0) + 1.42, 0.105]);
  mate.box('#cf4a50', [0.13, 0.2, 0.01], [0.93, y(1) + 2.35, 0.006]); mate.box('#8d9499', [0.12, 0.14, 0.03], [6.7, y(6.7) + 1.5, 0.01]);
  // Sombrilla plegada.
  brillo.add(new THREE.ConeGeometry(0.13, 0.95, 7).rotateX(Math.PI), ROJO, [5.45, y(5.4) + 2.15, 0.12]);

  // Acera, desde la nave hasta el solar, con su bordillo y las tapas de registro.
  const a0 = -8.75, a1 = 15, hondo = 2.3, sobre = 0.115;
  put(enMetros(malla(48, 4, (i, k) => { const s = a0 + (a1 - a0) * i; return [s, suelo(s, hondo * k) + sobre, hondo * k]; })), loseta(), false);
  for (let i = 0, n = 24, d = (a1 - a0) / n; i < n; i++) {
    const s = a0 + d * i, p = suelo(s, hondo) + sobre, q = suelo(s + d, hondo) + sobre;
    mate.box('#9b9890', [Math.hypot(d, q - p) + 0.01, 0.22, 0.14], [s + d / 2, (p + q) / 2 - 0.1, hondo], [0, 0, Math.atan2(q - p, d)]);
  }
  for (const [s, z] of [[8.9, 1.5], [11.4, 1.4], [7.9, 0.95], [-0.5, 1.2]]) mate.box('#5d4a3e', [0.5, 0.012, 0.42], [s, suelo(s, z) + sobre + 0.004, z]);
  brillo.box('#3a3430', [1.1, 0.02, 0.5], [12, suelo(12, 2.65) + 0.03, 2.65], [0, 0, Math.atan2(suelo(12.5, 2.6) - suelo(11.5, 2.6), 1)]);

  // Mesas de la calle y sillas apiladas.
  for (const [s, z, g] of [[2.25, 2.95, 0.05], [6.3, 2.95, 0], [7.05, 2.95, 0.02], [7.8, 2.95, -0.02], [12.35, 2.95, 0.04]]) mesa(mate, [s, suelo(s, z) + 0.02, z], g);
  for (const [s, z] of [[4.4, 0.75], [8.9, 0.55]]) mesa(mate, [s, suelo(s, z) + sobre, z]);
  for (const [s, g, n] of [[5.55, Math.PI / 2, 13], [6.15, -Math.PI / 2, 13], [7.2, Math.PI / 2, 13], [7.85, -Math.PI / 2, 12]]) pila(brillo, [s, suelo(s, 0.5) + sobre, 0.5], g, n);

  // Farola de hierro, como las del casco antiguo.
  const [fx, fz] = FAROL, f = suelo(fx, fz) + sobre;
  for (const [y0, y1, r] of [[0, 0.3, 0.17], [0.3, 0.42, 0.12], [0.42, 0.95, 0.095], [0.95, 1.05, 0.12], [1.05, 3.45, 0.05], [3.45, 3.55, 0.09]]) brillo.rod(NEGRO, [fx, f + y0, fz], [fx, f + y1, fz], r, 8);
  put(new THREE.CylinderGeometry(0.23, 0.13, 0.42, 4).translate(fx, f + 3.8, fz), bombilla(), false);
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) brillo.rod(NEGRO, [fx + a * 0.135, f + 3.57, fz + b * 0.135], [fx + a * 0.24, f + 4.02, fz + b * 0.24], 0.016, 4);
  brillo.add(new THREE.ConeGeometry(0.34, 0.2, 4), NEGRO, [fx, f + 4.11, fz]);
  brillo.rod(NEGRO, [fx, f + 4.2, fz], [fx, f + 4.36, fz], 0.035, 5);

  // El solar: un resto de tapia, el ciprés y la puerta de tela verde.
  const q = y(11.2);
  caja(rojo, '#c9b3a0', 10.6, 11.55, q - 0.5, q + 1.95, 0.2); caja(mate, '#9d9180', 10.65, 11.3, q - 0.4, q + 0.5, 0.45, 0.15);
  put(placa([11.75, 14.9, y(13) + 0.1, y(13) + 1.95], -0.1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: lienzo(512, 256, (c) => {
    c.fillStyle = '#44706a'; c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? 'rgba(20,45,42,.12)' : 'rgba(170,200,190,.10)'; c.fillRect(azar(i) * 512, 0, 14 + azar(i + 40) * 50, 256); }
    c.strokeStyle = 'rgba(205,215,208,.35)'; c.lineWidth = 1.5; for (let x = -256; x < 512; x += 18) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 256, 256); c.moveTo(x + 256, 0); c.lineTo(x, 256); c.stroke(); }
  }) }));
  for (const h of [0.32, 1.1, 1.95]) brillo.box('#7c2529', [3.2, 0.04, 0.04], [13.32, y(13) + h, -0.06]);
  for (const s of [11.7, 14.95]) brillo.box('#7c2529', [0.06, 2.5, 0.06], [s, y(s) + 0.8, -0.06]);
  for (const [s, h, r] of [[11.75, 1.25, 0.36], [12.15, 0.8, 0.3]]) mate.add(new THREE.ConeGeometry(r, h, 7), '#4d6b35', [s, y(s) + h / 2, 0.25]);

  put(enMetros(rojo.done()), ladrillo());
  cerrar(put, mate, brillo);
  return group;
}

// ---------- la nave del 29: el Catastro la parte en dos volúmenes, pero la fachada es una
const alta: Fachada['top'] = (height) => height(464.2, -203.5) + 3.65;
const nave: Fachada = {
  at: [461.5, -202.18], tono: CAL, top: alta,
  build(w) {
    const { L, B, T, group, put, suelo } = marco({ ...w, a: N0, c: [468.3, -204.75] }, 6.4);
    const mate = merge(), brillo = merge(), porton: Rect = [4.92, 7.87, suelo(6.4, 0), 2.85];
    pared(mate, CAL, L, B, T, [[porton[0], porton[1], B, porton[3]]]);
    for (const [x0, x1] of [[0, porton[0]], [porton[1], L]]) mate.box('#9ccac6', [x1 - x0, 1.12 - B, 0.012], [(x0 + x1) / 2, (1.12 + B) / 2, 0.006]);
    for (const x of [porton[0], porton[1]]) mate.box(CAL, [0.02, porton[3] - B, 0.16], [x, (porton[3] + B) / 2, -0.08]);
    mate.box('#d6d4ce', [porton[1] - porton[0], 0.02, 0.16], [6.4, porton[3], -0.08]);
    put(placa([porton[0], porton[1], B, porton[3]], -0.12), pulir(new THREE.MeshLambertMaterial({ map: lienzo(512, 512, (c) => {
      chapa('#6b757c', 'rgba(30,36,40,.5)')(c, 0, 512, 0, 512, 128);
      for (let i = 0; i < 70; i++) { c.fillStyle = i % 2 ? 'rgba(210,218,222,.05)' : 'rgba(35,42,48,.06)'; c.fillRect(azar(i) * 512, azar(i + 90) * 512, 8 + azar(i + 30) * 26, 14 + azar(i + 60) * 50); }
      c.fillStyle = '#23272a'; c.fillRect(268, 330, 22, 14);
    }) }), 'metal'), false);
    put(placa([1, 1.24, 2.95, 3.12], 0.01), pulir(new THREE.MeshLambertMaterial({ map: lienzo(96, 64, (c) => {
      c.fillStyle = '#1f3040'; c.fillRect(0, 0, 96, 64); c.fillStyle = '#eef1f3'; c.font = '700 42px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('29', 48, 34);
    }) }), 'azulejo'), false);
    mate.box('#d8d3b4', [0.3, 0.32, 0.12], [3.92, 1.85, 0.06]); mate.box('#4d4a35', [0.14, 0.14, 0.01], [3.95, 1.88, 0.125]);
    mate.box('#a9aaa6', [0.24, 0.26, 0.1], [3.87, 2.88, 0.05]); mate.box('#8b8a85', [0.36, 0.26, 0.012], [3.92, 0.88, 0.014]);
    brillo.rod('#8f5138', [-0.02, T + 0.02, 0.09], [L + 0.05, T - 0.04, 0.09], 0.07, 6);
    brillo.rod('#8b9195', [L - 0.12, suelo(L, 0.05), 0.05], [L - 0.12, 2.3, 0.05], 0.045, 6);
    brillo.box('#6b3a2c', [0.07, 2.1, 0.07], [L - 0.25, T + 0.25, 0.14]); // el palomillo de los cables
    for (let i = 0; i < 10; i++) { const x = (k: number) => 0.1 + (k * (L - 0.35)) / 10, h = (k: number) => 3.28 - (k % 2 ? 0.05 : 0); mate.rod('#4a4b4c', [x(i), h(i), 0.05], [x(i + 1), h(i + 1), 0.05], 0.03, 4); }
    cerrar(put, mate, brillo);
    return group;
  },
};
const resto: Fachada = { at: [465.6, -203.73], tono: CAL, top: alta, build: () => new THREE.Group() };

export const CARAPAPA: Fachada[] = [casa, costado([481.33, -192.45], true, undefined, pardo), costado([471.55, -190.53], false, '#8d8982'), nave, resto];
