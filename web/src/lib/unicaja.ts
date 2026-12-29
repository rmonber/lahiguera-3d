/** Unicaja, Ramón y Cajal, 4, y la casa del 6, con las capturas que pasó el mantenedor (octubre de 2026). Lo que no se ve en
 *  ellas sale de las fotos de fachada del Catastro. Medidas a ojo, en coordenadas de cada pared (ver fachada.ts).
 *  El logotipo es un dibujo aproximado. Que el rótulo luzca de noche es supuesto. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { azar, baranda, cerrar, enMetros, HIERRO, hueco, lienzo, marco, numero, pared, placa, reja, type Piezas, type Rect } from './fachada';
import { merge } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

const BLANCO = '#f3f2ee', CREMA = '#ecd5ad', OCRE = '#d6a052', AZUL = '#1d5d82', MARCO = '#2b83ab', MADERA = '#5b3520';

/** El abanico verde: cuatro hojas que salen de un punto. */
function abanico(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.fillStyle = '#4fdc6c';
  [[-62, -34, 0.78], [-31, -5, 0.96], [-2, 22, 1], [25, 47, 0.84]].forEach(([p, q, k]) => {
    const en = (g: number, d: number) => [x + Math.sin((g * Math.PI) / 180) * d, y - Math.cos((g * Math.PI) / 180) * d] as const;
    c.beginPath(); c.moveTo(x, y); c.lineTo(...en(p, r * k * 0.93)); c.lineTo(...en(q, r * k)); c.fill();
  });
}
const rotulo = () => lienzo(1024, 168, (c) => {
  c.fillStyle = AZUL; c.fillRect(0, 0, 1024, 168);
  abanico(c, 262, 142, 118);
  c.fillStyle = '#f4f7f8'; c.textBaseline = 'alphabetic';
  c.font = '700 88px system-ui, sans-serif'; c.fillText('Unicaja', 345, 116);
  c.font = '500 36px system-ui, sans-serif'; c.fillText('Agente', 745, 76); c.fillText('financiero', 745, 116);
});
const banderola = () => lienzo(160, 160, (c) => { c.fillStyle = AZUL; c.fillRect(0, 0, 160, 160); abanico(c, 84, 140, 116); });
/** Lo que se ve al fondo por la puerta: pared verde y cajero. */
const interior = () => lienzo(256, 288, (c) => {
  c.fillStyle = '#3c4a3f'; c.fillRect(0, 0, 256, 288);
  c.fillStyle = '#7fae3d'; c.fillRect(0, 60, 150, 190);
  c.fillStyle = '#b9cf8a'; c.beginPath(); c.moveTo(0, 60); c.lineTo(110, 60); c.lineTo(0, 170); c.fill();
  c.fillStyle = '#8d9698'; c.fillRect(36, 104, 84, 96); c.fillStyle = '#20282c'; c.fillRect(50, 116, 56, 38);
  c.fillStyle = '#c7ccce'; c.fillRect(50, 164, 56, 9); c.fillRect(50, 180, 34, 7);
  c.fillStyle = '#c9c4b4'; c.fillRect(0, 250, 256, 38);
});
const baldosa = () => lienzo(128, 128, (c) => {
  c.fillStyle = '#d3b49a'; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = ['#b56f4b', '#bd7853', '#ad6845'][Math.floor(azar(i) * 3)];
    c.fillRect((i % 3) * 42.7 + 1.5, Math.floor(i / 3) * 42.7 + 1.5, 39.7, 39.7);
  }
});

const noche: THREE.MeshLambertMaterial[] = [];
function luminoso(map: THREE.Texture) {
  const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 });
  noche.push(m);
  return m;
}
const rect = (x0: number, x1: number, y0: number, y1: number) =>
  new THREE.Path().moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1).lineTo(x0, y1).closePath();
/** Hueco en arco de medio punto: centro, radio, pie y arranque. */
const arco = (x: number, r: number, pie: number, y: number) =>
  new THREE.Path().moveTo(x - r, pie).lineTo(x + r, pie).lineTo(x + r, y).absarc(x, y, r, 0, Math.PI, false).lineTo(x - r, pie);
/** Recerco de `a` metros alrededor de ese arco. */
function rosca(x: number, r: number, pie: number, y: number, a: number, fondo: number) {
  const s = new THREE.Shape().moveTo(x + r, pie).lineTo(x + r + a, pie).lineTo(x + r + a, y).absarc(x, y, r + a, 0, Math.PI, false)
    .lineTo(x - r - a, pie).lineTo(x - r, pie).lineTo(x - r, y).absarc(x, y, r, Math.PI, 0, true);
  return new THREE.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: false, curveSegments: 16 });
}
/** Faldón de teja: cobijas que bajan de (y0, z0) a (y1, z1). */
function tejas(m: Piezas, x0: number, x1: number, y0: number, z0: number, y1: number, z1: number) {
  const n = Math.round((x1 - x0) / 0.2), largo = Math.hypot(y1 - y0, z1 - z0);
  m.box('#a5694a', [x1 - x0, 0.06, largo], [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.atan2(y0 - y1, z1 - z0), 0, 0]);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    m.rod(['#c08a62', '#b47a55', '#c99a72'][Math.floor(azar(i + 40) * 3)], [x, y0 + 0.05, z0], [x, y1 + 0.05, z1], 0.07, 6);
  }
}

/** Porche: de X0 al Ayuntamiento, y hasta donde llega hacia la calle. */
const X0 = 4.35, SALE = 2.45, ALTO = 6.1;
const banco: Fachada = {
  at: [120.3, -24.78], despejado: 6, tono: BLANCO,
  top: (height) => height(119.5, -25.3) + ALTO,
  obstaculo: [121.16, -24.66, 123.75, -24.3, 124.09, -26.73, 121.49, -27.09],
  night(k) { for (const m of noche) m.emissiveIntensity = k; },
  build(w) {
    const { L, B, T, group, put, suelo, luz } = marco(w, 2.2);
    const mate = merge(), brillo = merge(), azul = merge();
    const local: Rect = [0.25, 4.25, B, 2.6], ventana: Rect = [1.35, 3.35, 4.2, 5.45], puerta: Rect = [5.15, 6.1, 0.15, 2.25];
    const ax = 5.75, ar = 0.88, pie = 3.55, salto = 4.85; // arco de la galería de arriba

    const muro = new THREE.Shape().moveTo(0, B).lineTo(L, B).lineTo(L, T).lineTo(0, T).closePath();
    muro.holes.push(rect(...local), rect(...ventana), rect(...puerta), arco(ax, ar, pie, salto));
    mate.add(new THREE.ShapeGeometry(muro, 16), BLANCO);

    // Local: paneles azules, entrada metida y puerta de cristal con una hoja abierta.
    const [p0, p1] = [1.05, 2.85], pm = (p0 + p1) / 2, F = 0.55, alto = 2.45;
    for (const [x0, x1] of [[local[0], p0], [p1, local[1]]]) azul.box(AZUL, [x1 - x0, 2.6 - B, 0.06], [(x0 + x1) / 2, (2.6 + B) / 2, 0.01]);
    for (const [x, s] of [[p0, 1], [p1, -1]]) azul.quad('#194f70', F, 2.6 - B, [x, (2.6 + B) / 2, -F / 2], [0, (s * Math.PI) / 2, 0]);
    mate.quad('#d8d9d7', p1 - p0, F, [pm, 2.6, -F / 2], [Math.PI / 2, 0, 0]);
    mate.box('#cfccc4', [p1 - p0, 0.14 - B, F + 0.05], [pm, (0.14 + B) / 2, 0.02 - F / 2]);
    azul.box(AZUL, [p1 - p0, 2.6 - alto, 0.06], [pm, (2.6 + alto) / 2, -F + 0.03]);
    const fondo = new THREE.MeshLambertMaterial({ map: interior() });
    fondo.userData.luz = 'vidrio';
    put(placa([p0, p1, 0.14, alto], -F + 0.005), fondo, false);
    for (const x of [p0 + 0.04, pm, p1 - 0.04]) azul.box(MARCO, [0.08, alto - 0.14, 0.06], [x, (alto + 0.14) / 2, -F + 0.05]);
    for (const y of [0.2, alto - 0.05]) azul.box(MARCO, [p1 - p0, 0.1, 0.05], [pm, y, -F + 0.05]);
    // La hoja abierta, hacia la calle.
    const hoja = 0.8, zh = -F + 0.08 + hoja / 2, xh = p1 - 0.12;
    for (const z of [zh - hoja / 2 + 0.04, zh + hoja / 2 - 0.04]) azul.box(MARCO, [0.05, 2.15, 0.08], [xh, 1.25, z]);
    for (const y of [0.22, 2.28]) azul.box(MARCO, [0.05, 0.1, hoja], [xh, y, zh]);
    for (const [x, z, g] of [[pm - 0.2, -F + 0.09, 0], [xh - 0.035, zh + 0.22, Math.PI / 2]])
      azul.box('#7fe0b4', [0.12, 0.5, 0.02], [x, 1.2, z], [0, g, 0]); // tiradores
    mate.box('#eceeea', [0.3, 0.32, 0.01], [0.62, 1.45, 0.05]);
    mate.box('#e6d84a', [0.12, 0.24, 0.01], [p0 + 0.16, 1.75, -F + 0.09]);

    // Rótulo y banderola.
    const caja: Rect = [0.12, 4.32, 2.58, 3.27];
    azul.box('#194f70', [caja[1] - caja[0], caja[3] - caja[2], 0.2], [(caja[0] + caja[1]) / 2, (caja[2] + caja[3]) / 2, 0.1]);
    put(placa(caja, 0.205), luminoso(rotulo()), false);
    luz(2.2, 2.9, 0.6, '#2a9cff', 1.2);
    luz(4.38, 2.98, 0.9, '#4fdc6c', 0.4);
    const bz = 0.56, by = 2.98, lado = 0.66;
    azul.box('#194f70', [0.13, lado, lado], [4.38, by, bz]);
    put(mergeGeometries([-1, 1].map((s) => new THREE.PlaneGeometry(lado, lado).rotateY((s * Math.PI) / 2).translate(4.38 + s * 0.068, by, bz)))!, luminoso(banderola()), false);

    // Ventana ocre con su bandeja.
    const [v0, v1, u0, u1] = ventana;
    hueco(mate, brillo, ventana, OCRE, '#f3ebdc', 0.74);
    for (const x of [v0 - 0.14, v1 + 0.14]) mate.box(CREMA, [0.28, u1 - u0 + 0.28, 0.04], [x, (u0 + u1) / 2 + 0.14, 0.02]);
    mate.box(CREMA, [v1 - v0, 0.28, 0.04], [(v0 + v1) / 2, u1 + 0.14, 0.02]);
    mate.box(OCRE, [v1 - v0 + 0.66, 0.07, 0.3], [(v0 + v1) / 2, u0 - 0.035, 0.15]);
    const bandeja = new THREE.Shape().moveTo(v0 - 0.3, u0 - 0.07).lineTo(v0 + 0.3, u0 - 0.62).lineTo(v1 - 0.3, u0 - 0.62).lineTo(v1 + 0.3, u0 - 0.07).closePath();
    mate.add(new THREE.ExtrudeGeometry(bandeja, { depth: 0.08, bevelEnabled: false }), CREMA);
    baranda(brillo, [v0 - 0.28, u0, 0.27], [v1 + 0.28, u0, 0.27], 0.24);

    // Galería en arco, con su barandilla y dos platos en la pared.
    const G = 1.5, g0 = ax - ar - 0.12, g1 = L - 0.02, gm = (g0 + g1) / 2, techo = T - 0.12;
    mate.quad('#e9e4d8', g1 - g0, techo - pie, [gm, (techo + pie) / 2, -G]);
    for (const [x, s] of [[g0, 1], [g1, -1]]) mate.quad('#ded8ca', G, techo - pie, [x, (techo + pie) / 2, -G / 2], [0, (s * Math.PI) / 2, 0]);
    mate.quad('#a5694a', g1 - g0, G, [gm, pie, -G / 2], [-Math.PI / 2, 0, 0]);
    mate.quad('#d9d2c2', g1 - g0, G, [gm, techo, -G / 2], [Math.PI / 2, 0, 0]);
    for (let x = g0 + 0.2; x < g1; x += 0.42) mate.box(MADERA, [0.1, 0.13, G], [x, techo - 0.07, -G / 2]);
    for (const x of [ax - 0.2, ax + 0.3]) mate.add(new THREE.CircleGeometry(0.13, 16), '#3f6da0', [x, 4.95, -G + 0.01]);
    mate.add(rosca(ax, ar, pie, salto, 0.17, 0.05), OCRE);
    mate.add(rosca(ax, ar - 0.001, pie, salto, 0.02, 0.3), CREMA, [0, 0, -0.3]); // grueso del arco
    baranda(brillo, [ax - ar, pie, -0.06], [ax + ar, pie, -0.06], 0.95, true);

    // Cornisa, teja sobre la galería y remate curvo del resto.
    const fin = 4.75;
    mate.box(OCRE, [L, 0.09, 0.2], [L / 2, T - 0.2, 0.1]);
    mate.box(CREMA, [L, 0.12, 0.13], [L / 2, T - 0.3, 0.065]);
    tejas(mate, fin + 0.05, L, T + 0.3, -0.7, T - 0.08, 0.32);
    const cx = fin / 2, h1 = T + 0.95, h2 = T + 1.65, h3 = T + 2.35, medio = 0.72;
    const curva = (s: THREE.Shape, d: number) => s.moveTo(0, T - 0.15).lineTo(fin, T - 0.15).lineTo(fin, h1 - d)
      .lineTo(fin - 0.4, h1 - d).quadraticCurveTo(cx + medio + 0.12, h1 - d - 0.02, cx + medio - d, h2).lineTo(cx + medio - d, h3 - 0.3 - d).lineTo(cx, h3 - d)
      .lineTo(cx - medio + d, h3 - 0.3 - d).lineTo(cx - medio + d, h2).quadraticCurveTo(cx - medio - 0.12, h1 - d - 0.02, 0.4, h1 - d).lineTo(0, h1 - d).closePath();
    mate.add(new THREE.ExtrudeGeometry(curva(new THREE.Shape(), 0), { depth: 0.3, bevelEnabled: false, curveSegments: 14 }), OCRE, [0, 0, -0.3]);
    mate.add(new THREE.ShapeGeometry(curva(new THREE.Shape(), 0.07), 14), CREMA, [0, 0, 0.012]);
    mate.add(new THREE.ShapeGeometry(curva(new THREE.Shape(), 0.07), 14), BLANCO, [fin, 0, -0.312], [0, Math.PI, 0]);
    mate.quad(BLANCO, fin - 0.7, 0.42, [cx, T + 0.33, 0.022]);
    mate.quad(BLANCO, 0.8, 1.05, [cx, h2 - 0.02, 0.022]);
    for (const s of [-1, 1]) mate.box('#b06c4a', [0.86, 0.06, 0.46], [cx + s * 0.37, h3 - 0.1, -0.15], [0, 0, -s * 0.39]);
    for (const x of [0.2, fin - 0.2]) {
      mate.box(CREMA, [0.36, 0.1, 0.36], [x, h1 + 0.03, -0.15]);
      mate.add(new THREE.SphereGeometry(0.17, 12, 9), '#c9ad7d', [x, h1 + 0.24, -0.15]);
    }
    brillo.rod('#8b9093', [fin - 0.9, T, -0.6], [fin - 0.9, h3 + 0.5, -0.6], 0.018);
    for (let i = 0; i < 5; i++) brillo.box('#8b9093', [0.5 - i * 0.05, 0.015, 0.015], [fin - 0.9, h3 + 0.35, -0.8 + i * 0.12]);

    // Porche de entrada a la vivienda.
    const za = 1.18, r = 0.78, frente: Rect = [X0 + 0.5, L - 0.28, 0.1, 2.35], fm = (frente[0] + frente[1]) / 2;
    const lateral = new THREE.Shape().moveTo(0, B).lineTo(SALE, B).lineTo(SALE, 2.78).lineTo(0, 3.38).closePath();
    lateral.holes.push(arco(za, r, 0.82, 1.7));
    mate.add(new THREE.ExtrudeGeometry(lateral, { depth: 0.24, bevelEnabled: false, curveSegments: 14 }), BLANCO, [X0 + 0.24, 0, 0], [0, -Math.PI / 2, 0]);
    baranda(brillo, [X0 + 0.12, 0.82, za - r], [X0 + 0.12, 0.82, za + r], 0.8, true);
    for (const [x0, x1] of [[X0, frente[0]], [frente[1], L]]) mate.box(BLANCO, [x1 - x0, frente[3] - B, 0.24], [(x0 + x1) / 2, (frente[3] + B) / 2, SALE - 0.12]);
    mate.box(BLANCO, [L - X0, 2.78 - frente[3], 0.24], [(X0 + L) / 2, (2.78 + frente[3]) / 2, SALE - 0.12]);
    mate.box(MADERA, [frente[1] - frente[0] + 0.3, 0.24, 0.04], [fm, frente[3] + 0.1, SALE + 0.01]);
    tejas(mate, X0 - 0.06, L, 3.5, 0, 2.86, SALE + 0.2);
    mate.quad('#e4dccb', L - X0, SALE, [(X0 + L) / 2, 2.76, SALE / 2], [Math.PI / 2, 0, 0]);
    mate.box('#ad6845', [L - X0 + 0.02, 0.12 - B, SALE + 0.22], [(X0 + L) / 2, (0.12 + B) / 2, (SALE + 0.22) / 2]);
    // Cancela de dos hojas: chapa abajo, barrotes y puntas arriba.
    const ancho = frente[1] - frente[0];
    brillo.box(HIERRO, [ancho, 0.5, 0.03], [fm, 0.4, SALE - 0.1]);
    for (let i = 0; i <= 12; i++) {
      const k = i / 12, h = 1.5 + 0.42 * (1 - Math.abs(k - 0.5) * 2) ** 1.6;
      brillo.box(HIERRO, [i % 6 ? 0.018 : 0.045, h - 0.15, 0.03], [frente[0] + ancho * k, (h + 0.15) / 2, SALE - 0.1]);
      brillo.box('#6d7276', [0.035, 0.09, 0.035], [frente[0] + ancho * k, h + 0.03, SALE - 0.1], [0, Math.PI / 4, 0]);
    }
    brillo.box(HIERRO, [ancho, 0.035, 0.035], [fm, 1.12, SALE - 0.1]);
    // Puerta de madera al fondo.
    hueco(mate, brillo, puerta, '#c99a68', MADERA, 1);
    for (const x of [5.4, 5.85]) for (const y of [0.7, 1.65]) brillo.box('#6f4429', [0.32, 0.7, 0.02], [x, y, -0.09]);
    for (const x of [puerta[0] - 0.09, puerta[1] + 0.09]) mate.box('#b9835a', [0.18, 2.3, 0.04], [x, 1.2, 0.02]);
    put(placa([4.42, 4.6, 1.72, 1.85], SALE + 0.012), numero('4'), false);

    // Solería de barro delante del banco.
    const patio = new THREE.PlaneGeometry(X0, SALE + 0.2, 8, 5).rotateX(-Math.PI / 2).translate(X0 / 2, 0, (SALE + 0.2) / 2), pos = patio.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setY(i, suelo(pos.getX(i), pos.getZ(i)) + 0.04);
    patio.computeVertexNormals();
    const barro = baldosa();
    barro.wrapS = barro.wrapT = THREE.RepeatWrapping;
    put(enMetros(patio), new THREE.MeshLambertMaterial({ map: barro }), false);

    // Cables, alarma y cámara.
    mate.box('#2b2c2e', [X0, 0.025, 0.025], [X0 / 2, 3.38, 0.04]);
    mate.box('#e9ebea', [0.26, 0.2, 0.12], [0.42, 3.62, 0.06]);
    mate.box('#2c5fa8', [0.09, 0.09, 0.01], [0.46, 3.63, 0.125]);
    brillo.box('#33363a', [0.08, 0.08, 0.18], [4.2, 3.6, 0.1]);

    put(azul.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'plastico'));
    cerrar(put, mate, brillo);
    return group;
  },
};

/** Dintel algo curvo: rellena las esquinas de arriba de un hueco recto. */
function rebajado(m: Piezas, color: string, [x0, x1, , y1]: Rect, f = 0.16) {
  m.add(new THREE.ShapeGeometry(new THREE.Shape().moveTo(x0, y1 - f).quadraticCurveTo((x0 + x1) / 2, y1 + f, x1, y1 - f).lineTo(x1, y1).lineTo(x0, y1).closePath(), 8), color, [0, 0, 0.004]);
}
const casa6: Fachada = {
  at: [114.1, -29.58], tono: BLANCO,
  build(w) {
    const { L, B, T, group, put } = marco(w, 3.6);
    const mate = merge(), brillo = merge(), ejes = [1.3, 3.55, 5.8];
    const bajas: Rect[] = [[0.75, 1.85, 0.5, 2.85], [5.25, 6.35, 0.5, 2.85]], puerta: Rect = [2.95, 4.15, B, 3];
    const balcones = ejes.map((x): Rect => [x - 0.55, x + 0.55, 3.95, 6.2]), altas = ejes.map((x): Rect => [x - 0.45, x + 0.45, T - 1.35, T - 0.65]);
    pared(mate, BLANCO, L, B, T, [...bajas, puerta, ...balcones, ...altas]);
    for (const h of [...bajas, ...balcones]) hueco(mate, brillo, h, '#dcdad3', '#c9a878', 1);
    for (const h of altas) { hueco(mate, brillo, h, '#dcdad3', '#cfa568', 0); reja(brillo, h, 0.05); }
    for (const h of [...bajas, ...balcones, ...altas, puerta]) rebajado(mate, BLANCO, h, h[1] - h[0] > 1 ? 0.16 : 0.1);
    for (const h of bajas) reja(brillo, [h[0] - 0.05, h[1] + 0.05, h[2] - 0.1, h[3] - 0.05]);
    for (const x of ejes) {
      const a = x - 0.85, b = x + 0.85, f = 0.5;
      mate.box('#c9c8c3', [b - a, 0.12, f], [x, 3.87, f / 2]);
      baranda(brillo, [a, 3.93, f - 0.03], [b, 3.93, f - 0.03], 0.98, true);
      for (const q of [a, b]) { baranda(brillo, [q, 3.93, 0], [q, 3.93, f - 0.03], 0.98); brillo.box(HIERRO, [0.05, 0.3, 0.3], [q, 3.68, 0.15]); }
    }
    // Puerta de madera de dos hojas.
    const pm = (puerta[0] + puerta[1]) / 2, pw = puerta[1] - puerta[0];
    for (const [x, s] of [[puerta[0], 1], [puerta[1], -1]]) mate.quad('#dcdad3', 0.3, puerta[3] - B, [x, (puerta[3] + B) / 2, -0.15], [0, (s * Math.PI) / 2, 0]);
    mate.box('#c9c8c3', [pw, 0.1 - B, 0.32], [pm, (0.1 + B) / 2, -0.14]);
    brillo.quad(MADERA, pw, puerta[3] - 0.1, [pm, (puerta[3] + 0.1) / 2, -0.28]);
    for (const x of [pm - 0.29, pm + 0.29]) for (const y of [0.55, 1.35, 2.2]) brillo.box('#7a4b2c', [0.42, 0.62, 0.02], [x, y, -0.27]);
    brillo.box('#1f1510', [0.02, puerta[3] - 0.15, 0.03], [pm, 1.55, -0.27]);
    put(placa([pm - 0.12, pm + 0.12, 3.14, 3.32], 0.012), numero('6'), false);

    // Cornisa, canalón, cables y el espejo de la esquina.
    mate.box('#e6e4dd', [L, 0.16, 0.22], [L / 2, T - 0.2, 0.11]);
    mate.box('#f6f5f1', [L, 0.12, 0.36], [L / 2, T - 0.06, 0.18]);
    for (const [y, z] of [[3.45, 0.03], [3.5, 0.05]]) mate.box('#d2d1cc', [L, 0.025, 0.025], [L / 2, y, z]);
    mate.box('#e4e3de', [0.3, 0.42, 0.14], [L - 0.45, 3.75, 0.07]);
    mate.box('#e4e3de', [0.05, 4.4, 0.05], [L - 0.15, 5.9, 0.04]);
    cerrar(put, mate, brillo);
    return group;
  },
};

/** El costado del 6 que cierra el patio del banco: enfoscado rojizo con una cenefa de mosaico. */
const costado6: Fachada = {
  at: [116.73, -24.4],
  build(w) {
    const { L, B, T, group, put } = marco(w, 1.5);
    const mate = merge(), V = 3.42; // lo que asoma por delante del banco
    pared(mate, BLANCO, L, B, T, []);
    mate.quad('#a97a65', V - 0.32, 3.2, [V / 2, 4.05, 0.012]);
    mate.box(OCRE, [V, 0.09, 0.2], [V / 2, 5.9, 0.1]);
    mate.box(CREMA, [V, 0.12, 0.13], [V / 2, 5.8, 0.065]);
    mate.box('#2b2c2e', [V, 0.03, 0.03], [V / 2, 3.1, 0.03]);
    mate.box('#dcdcd6', [0.3, 0.6, 0.1], [V - 0.3, 1.35, 0.05]);
    put(placa([0.1, V - 0.02, 1.95, 2.42], 0.014), new THREE.MeshLambertMaterial({ map: lienzo(512, 72, (c) => {
      for (let i = 0; i < 128 * 18; i++) {
        const x = i % 128, y = Math.floor(i / 128), oro = y > 4 && y < 13 && x > 3 && x < 124, v = azar(i);
        c.fillStyle = oro ? ['#c9a24f', '#e0c98a', '#b98a3a'][Math.floor(v * 3)] : ['#2f7d5b', '#4c9a74', '#256349'][Math.floor(v * 3)];
        c.fillRect(x * 4, y * 4, 4, 4);
      }
    }) }), false);
    cerrar(put, mate, null);
    return group;
  },
};

export const UNICAJA: Fachada[] = [banco, casa6, costado6];
