/** Las dos casas que flanquean el Covirán de la Gran Vía: la de ladrillo del 24 y la rosa de la esquina. Lo que se ve en las
 *  capturas del mantenedor (2026) manda; el resto, según las fotos de fachada del Catastro. Medidas a ojo, en
 *  coordenadas de cada pared (ver fachada.ts). */
import * as THREE from 'three';
import { azar, enMetros, lienzo, marco, pared, placa, type Rect } from './fachada';
import { merge, type V } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

type Pared = Parameters<Fachada['build']>[0];
type Piezas = ReturnType<typeof merge>;
const HIERRO = '#212327', ROSA = '#e2ad97', SOMBRA = '#b98672', PIEDRA = '#8a7468';

/** Aparejo de ladrillo: 1 x 1 m, con cuatro piezas por hilada. */
const aparejo = (tono: [number, number, number], llaga: string, hiladas: number) => lienzo(256, 512, (c) => {
  c.fillStyle = llaga; c.fillRect(0, 0, 256, 512);
  const h = 512 / hiladas;
  for (let y = 0; y < hiladas; y++)
    for (let x = -1; x < 4; x++) {
      const v = 0.88 + azar((y * 5 + ((x + 4) % 4)) * 3 + hiladas) * 0.22;
      c.fillStyle = `rgb(${tono.map((k) => Math.min(255, Math.round(k * v))).join(',')})`;
      c.fillRect(x * 64 + (y % 2) * 32 + 2, y * h + 1.5, 60, h - 3);
    }
});
const material = (map: THREE.CanvasTexture) => {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshLambertMaterial({ map });
};
// Un material para todas las paredes iguales.
const unico = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const amarillo = unico(() => material(aparejo([222, 184, 126], '#b9a07a', 14)));
const rojo = unico(() => material(aparejo([190, 128, 96], '#b3a08c', 12)));
const granito = unico(() => material(lienzo(256, 256, (c) => {
  c.fillStyle = '#b7b8b6'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(90,92,95,.28)' : 'rgba(235,235,232,.35)'; c.fillRect(azar(i) * 256, azar(i + 9000) * 256, 2.5, 2.5); }
  c.strokeStyle = '#8f908e'; c.lineWidth = 2;
  for (let y = 0; y < 3; y++) { c.strokeRect(0, y * 85, 256, 85); c.beginPath(); c.moveTo(y % 2 ? 64 : 192, y * 85); c.lineTo(y % 2 ? 64 : 192, y * 85 + 85); c.stroke(); }
})));

/** Barandilla de hierro entre dos puntos, con remate de volutas insinuado. */
function baranda(m: Piezas, a: V, b: V, alto: number, volutas = false) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), giro = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), n = Math.max(2, Math.round(L / 0.12));
  const en = (k: number, y: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + y, a[2] + (b[2] - a[2]) * k];
  for (const y of volutas ? [0.05, alto * 0.72, alto] : [0.05, alto]) m.box(HIERRO, [L, 0.03, 0.03], en(0.5, y), [0, giro, 0]);
  for (let i = 0; i <= n; i++) m.box(HIERRO, [0.016, alto, 0.016], en(i / n, alto / 2));
  if (volutas) for (let i = 0; i < n; i += 2) m.box(HIERRO, [0.09, 0.09, 0.012], en((i + 1) / n, alto * 0.86), [0, giro, Math.PI / 4]);
}
/** Reja de ventana, sobrepuesta a la pared. */
function reja(m: Piezas, [x0, x1, y0, y1]: Rect, z = 0.09) {
  const n = Math.round((x1 - x0) / 0.12);
  for (let i = 0; i <= n; i++) m.box(HIERRO, [0.016, y1 - y0, 0.016], [x0 + ((x1 - x0) * i) / n, (y0 + y1) / 2, z]);
  for (const y of [y0, y0 + 0.22, y1 - 0.22, y1]) m.box(HIERRO, [x1 - x0, 0.022, 0.022], [(x0 + x1) / 2, y, z]);
  for (const x of [x0, x1]) for (const y of [y0 + 0.1, y1 - 0.1]) m.box(HIERRO, [0.02, 0.02, z], [x, y, z / 2]);
}
/** Hueco metido hacia dentro: jambas, cristal o persiana. */
function hueco(m: Piezas, brillo: Piezas, [x0, x1, y0, y1]: Rect, jamba: string, persiana: string, bajada: number, z = 0) {
  const F = 0.16, x = (x0 + x1) / 2, y = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
  for (const [q, s] of [[x0, 1], [x1, -1]]) m.quad(jamba, F, h, [q, y, z - F / 2], [0, (s * Math.PI) / 2, 0]);
  m.quad(jamba, w, F, [x, y1, z - F / 2], [Math.PI / 2, 0, 0]);
  m.quad(jamba, w, F, [x, y0, z - F / 2], [-Math.PI / 2, 0, 0]);
  brillo.quad('#2b333c', w, h, [x, y, z - F + 0.01]);
  brillo.box('#5a4436', [0.05, h, 0.03], [x, y, z - F + 0.03]);
  if (bajada) m.box(persiana, [w, h * bajada, 0.03], [x, y1 - (h * bajada) / 2, z - F + 0.05]);
}
function cerrar(put: ReturnType<typeof marco>['put'], mate: Piezas, brillo: Piezas) {
  put(mate.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  put(brillo.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'oscuro'));
}
const numero = (n: string) => pulir(new THREE.MeshLambertMaterial({ map: lienzo(128, 96, (c) => {
  c.fillStyle = '#f7f3e8'; c.fillRect(0, 0, 128, 96); c.strokeStyle = '#2f4c86'; c.lineWidth = 6; c.strokeRect(6, 6, 116, 84);
  c.fillStyle = '#1b222b'; c.font = '700 58px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 64, 51);
}) }), 'azulejo');

/** 24, planta baja: ventana con reja, porche con cancela y la terraza que hace de techo. */
const bajo24: Fachada = {
  at: [152.1, 38.15], pisos: 1, terraza: true, tono: '#d9b57e',
  build(w) {
    const { L, B, T, group, put, loc } = marco(w, 3.6);
    const mate = merge(), brillo = merge(), ladrillo = merge(), zocalo = merge(), techo = T - 0.24;
    const V: Rect = [0.75, 1.95, 1.2, techo - 0.25], P: Rect = [2.5, 4.92, B, techo], F = 1.1, pm = (P[0] + P[1]) / 2;
    pared(ladrillo, '#ffffff', L, B, techo, [V, P]);
    zocalo.box('#ffffff', [P[0], 0.85 - B, 0.05], [P[0] / 2, (0.85 + B) / 2, 0.025]);
    zocalo.box('#ffffff', [1.25, 0.85 - B, 0.2], [P[0] + 0.625, (0.85 + B) / 2, -0.05]);
    hueco(mate, brillo, V, '#cda56c', '#bd9468', 0.45);
    reja(brillo, [V[0] - 0.08, V[1] + 0.08, V[2] - 0.08, V[3] + 0.08]);

    // Porche: suelo, paredes de ladrillo y puerta de madera al fondo.
    for (const [x, s] of [[P[0], 1], [P[1], -1]]) ladrillo.quad('#ffffff', F, techo - B, [x, (techo + B) / 2, -F / 2], [0, (s * Math.PI) / 2, 0]);
    ladrillo.quad('#ffffff', P[1] - P[0], techo - B, [pm, (techo + B) / 2, -F]);
    mate.box('#a8785a', [P[1] - P[0], 0.1, F], [pm, 0.08, -F / 2]);
    mate.quad('#ece6d8', P[1] - P[0], F, [pm, techo - 0.005, -F / 2], [Math.PI / 2, 0, 0]);
    const d0 = 2.95, d1 = 3.9, dm = (d0 + d1) / 2;
    brillo.box('#8a4f24', [d1 - d0 + 0.14, 2.17, 0.06], [dm, 1.2, -F + 0.03]);
    brillo.box('#6e3b19', [d1 - d0, 2.08, 0.04], [dm, 1.16, -F + 0.07]);
    for (const x of [dm - 0.22, dm + 0.22]) for (const y of [0.55, 1.18, 1.8]) brillo.box('#8f5529', [0.32, 0.48, 0.02], [x, y, -F + 0.1]);
    brillo.box('#c9a24a', [0.04, 0.12, 0.05], [d1 - 0.1, 1.15, -F + 0.12]);
    put(placa([dm - 0.12, dm + 0.12, 2.32, 2.5], -F + 0.02), numero('24'), false);
    baranda(brillo, [P[0], 0.85, -0.05], [3.75, 0.85, -0.05], 0.62, true);
    baranda(brillo, [3.8, 0.12, -0.05], [4.88, 0.12, -0.05], 1.36, true);

    // Losa de la terraza, que vuela sobre la acera, y su barandilla.
    const sale = 0.6;
    mate.box('#efeae0', [L + 0.05, 0.24, sale], [L / 2, T - 0.12, sale / 2]);
    mate.box('#e2dccf', [L - 0.05, 0.05, sale - 0.06], [L / 2, T - 0.26, (sale - 0.06) / 2]);
    mate.quad('#b5714f', L, 0.6, [L / 2, T, -0.3], [-Math.PI / 2, 0, 0]);
    mate.quad('#b5714f', L + 0.75, 2.7, [L / 2 - 0.375, T, -1.9], [-Math.PI / 2, 0, 0]);
    baranda(brillo, [0.04, T, sale - 0.05], [L - 0.04, T, sale - 0.05], 0.98, true);
    for (const x of [0.04, L - 0.04]) baranda(brillo, [x, T, 0], [x, T, sale - 0.05], 0.98);

    // Muro de ladrillo que separa la terraza de la tienda.
    const p = loc(149.55, 37.65), q = loc(150.35, 34.5), largo = Math.hypot(p.x - q.x, p.z - q.z) + 0.4;
    const giro = Math.atan2(p.x - q.x, p.z - q.z), cx = (p.x + q.x) / 2 - 0.13 + Math.sin(giro) * 0.2, cz = (p.z + q.z) / 2 + Math.cos(giro) * 0.2;
    ladrillo.box('#ffffff', [0.24, 2.35, largo], [cx, T + 1.175, cz], [0, giro, 0]);
    mate.box('#cfc6b4', [0.3, 0.05, largo + 0.04], [cx, T + 2.37, cz], [0, giro, 0]);

    put(enMetros(ladrillo.done()), amarillo());
    put(enMetros(zocalo.done()), granito());
    cerrar(put, mate, brillo);
    return group;
  },
};

/** 24, planta alta: retirada, da a la terraza. */
const alto24: Fachada = {
  at: [152.68, 35.73], pisos: 2, tono: '#d9b57e',
  build(w) {
    const { L, B, T, group, put } = marco(w, 2.5);
    const mate = merge(), brillo = merge(), ladrillo = merge(), s = T - 2.95; // suelo de la terraza, más o menos
    const puerta: Rect = [1.15, 2.1, s, s + 2.15], ventana: Rect = [3, 4.35, s + 0.85, s + 2.15];
    pared(ladrillo, '#ffffff', L, B, T, [puerta, ventana]);
    hueco(mate, brillo, puerta, '#cda56c', '#bd9468', 0.55);
    hueco(mate, brillo, ventana, '#cda56c', '#bd9468', 0.7);
    mate.box('#e9e2d3', [L, 0.16, 0.4], [L / 2, T - 0.06, 0.2]);
    ladrillo.box('#ffffff', [0.5, 1.3, 0.5], [0.3, T + 0.5, -0.5]); // chimenea
    mate.box('#cfc6b4', [0.62, 0.07, 0.62], [0.3, T + 1.18, -0.5]);
    put(enMetros(ladrillo.done()), amarillo());
    cerrar(put, mate, brillo);
    return group;
  },
};

/** Zócalo de granito y alero volado de la casa rosa. */
function vestir(mate: Piezas, zocalo: Piezas, L: number, B: number, T: number, vuelo: number, tramos: [number, number][]) {
  for (const [x0, x1] of tramos) {
    zocalo.box('#ffffff', [x1 - x0, 1.25 - B, 0.05], [(x0 + x1) / 2, (1.25 + B) / 2, 0.025]);
    mate.box('#d8c9bd', [x1 - x0, 0.05, 0.08], [(x0 + x1) / 2, 1.27, 0.04]);
  }
  mate.box(ROSA, [L, 0.1, vuelo], [L / 2, T - 0.06, vuelo / 2], [0.12, 0, 0]);
  mate.box('#9b6b52', [L, 0.05, vuelo + 0.04], [L / 2, T + 0.02, vuelo / 2], [0.12, 0, 0]);
  mate.box('#6b5a50', [L, 0.13, 0.1], [L / 2, T - 0.05 - vuelo * 0.06, vuelo + 0.03]); // canalón
}

const frenteRosa: Fachada = {
  at: [136.7, 36.88], tono: ROSA,
  build(w) {
    const { L, B, T, group, put } = marco(w, 1);
    const mate = merge(), brillo = merge(), zocalo = merge();
    const cochera: Rect = [7, 10, B, 2.45], arriba: Rect[] = [[0.35, 0.95, 6.45, 7.7], [1.45, 2.35, 5.8, 7.75], [4.1, 4.8, 6.5, 7.6]];
    pared(mate, ROSA, L, B, T, [cochera, ...arriba, [4.3, 6.2, 2.9, 5.3]]);
    mate.quad(SOMBRA, 1.9, 2.4, [5.25, 4.1, 0]); // el fondo del hueco, siempre en sombra
    for (const h of arriba) { hueco(mate, brillo, h, PIEDRA, '#75604f', 0.35); marcoPiedra(mate, h); }
    vestir(mate, zocalo, L, B, T, 1.15, [[0, cochera[0]], [cochera[1], L]]);

    // Cochera, con su recerco de piedra.
    const cm = (cochera[0] + cochera[1]) / 2, cw = cochera[1] - cochera[0];
    brillo.box('#565c5e', [cw, cochera[3] - B, 0.05], [cm, (cochera[3] + B) / 2, -0.2]);
    for (let y = 0.35; y < cochera[3]; y += 0.35) brillo.box('#454a4c', [cw, 0.02, 0.02], [cm, y, -0.17]);
    for (const [x, s] of [[cochera[0], 1], [cochera[1], -1]]) mate.quad(PIEDRA, 0.2, cochera[3] - B, [x, (cochera[3] + B) / 2, -0.1], [0, (s * Math.PI) / 2, 0]);
    marcoPiedra(mate, cochera, 0.2);

    // Cuerpo volado: dos miradores con un hueco entre ellos y, sobre el primero, la terraza.
    const Z = 0.8, y0 = 2.9, terraza = 6.35, fin = L - 0.35;
    const x0 = 1.3, x1 = 4.3, x2 = 6.2, x3 = 5.4, rendija = 5.3; // x3: donde acaba la terraza
    const cara = merge(), v1: Rect = [2.2, 3.25, 3.65, 5.1], v2: Rect = [8.7, 9.85, 3.65, 5.1];
    pared(cara, ROSA, L, y0, T - 0.1, [[0, x0, y0, T - 0.1], [fin, L, y0, T - 0.1], [x1, x2, y0, rendija], [x0, x3, terraza, T - 0.1], v1, v2]);
    put(cara.done().translate(0, 0, Z), new THREE.MeshLambertMaterial({ vertexColors: true }));
    for (const v of [v1, v2]) { hueco(mate, brillo, v, PIEDRA, '#75604f', 0.3, Z); marcoPiedra(mate, v, 0.13, Z); }
    const lado = (x: number, a: number, b: number, s: number, color = ROSA) => mate.quad(color, Z, b - a, [x, (a + b) / 2, Z / 2], [0, (s * Math.PI) / 2, 0]);
    lado(x0, y0, terraza, -1); lado(x1, y0, rendija, 1, SOMBRA); lado(x2, y0, rendija, -1, '#cf9c86'); lado(x3, terraza, T, -1); lado(fin, y0, T, 1);
    for (const [a, b, y] of [[x0, x1, y0], [x2, fin, y0], [x1, x2, rendija]]) mate.quad(SOMBRA, b - a, Z, [(a + b) / 2, y, Z / 2], [Math.PI / 2, 0, 0]);
    mate.quad('#a8674c', x3 - x0, Z, [(x0 + x3) / 2, terraza - 0.5, Z / 2], [-Math.PI / 2, 0, 0]);
    for (const [a, b] of [[[x0, terraza, Z - 0.05], [x3, terraza, Z - 0.05]], [[x0 + 0.03, terraza, 0], [x0 + 0.03, terraza, Z - 0.05]]] as [V, V][]) baranda(brillo, a, b, 0.5);
    // La cara de dentro del pretil.
    mate.quad(ROSA, x3 - x0, 0.5, [(x0 + x3) / 2, terraza - 0.25, Z - 0.03], [0, Math.PI, 0]);
    // Contador, caja de registro y cable.
    mate.box('#dba78f', [0.26, 0.4, 0.09], [0.95, 1.55, 0.05]);
    mate.box('#e6e6e2', [0.24, 0.4, 0.09], [0.95, 1.12, 0.09]);
    mate.box('#c9c9c4', [0.4, 0.18, 0.1], [0.8, 3.45, 0.05]);
    for (const [y, z] of [[3.3, 0.03], [3.26, 0.05]]) mate.box('#2b2c2e', [1.3, 0.02, 0.02], [0.65, y, z]);
    put(enMetros(zocalo.done()), granito());
    cerrar(put, mate, brillo);
    return group;
  },
};

/** Recerco de piedra alrededor de un hueco. */
function marcoPiedra(m: Piezas, [x0, x1, y0, y1]: Rect, a = 0.12, z = 0) {
  for (const x of [x0 - a / 2, x1 + a / 2]) m.box(PIEDRA, [a, y1 - y0, 0.05], [x, (y0 + y1) / 2, z + 0.025]);
  m.box(PIEDRA, [x1 - x0 + 2 * a, a, 0.05], [(x0 + x1) / 2, y1 + a / 2, z + 0.025]);
  if (y0 > 1) m.box(PIEDRA, [x1 - x0 + 2 * a, 0.08, 0.09], [(x0 + x1) / 2, y0 - 0.04, z + 0.045]);
}

const ladoRosa: Fachada = {
  at: [131.78, 29.03], tono: ROSA,
  build(w) {
    const { L, B, T, group, put } = marco(w, 9.7);
    const mate = merge(), brillo = merge(), zocalo = merge();
    const bajas: Rect[] = [[2.7, 3.8, 3, 4.45], [5.4, 6.5, 3, 4.45]], altas: Rect[] = [[5.75, 6.7, 5.75, 7.9], [9.85, 10.8, 5.75, 7.9]], chica: Rect = [12.1, 12.75, 6.7, 7.9];
    const r = 0.52, px = 9.7, py = 2.35, puerta: Rect = [px - r, px + r, B, py + r];
    pared(mate, ROSA, L, B, T, [...bajas, ...altas, chica, puerta]);
    for (const h of [...bajas, ...altas, chica]) { hueco(mate, brillo, h, PIEDRA, '#7d6755', 0.35); marcoPiedra(mate, h); }
    for (const h of bajas) reja(brillo, [h[0] - 0.06, h[1] + 0.06, h[2] - 0.06, h[3] + 0.06]);
    vestir(mate, zocalo, L, B, T, 0.5, [[0, px - r - 0.2], [px + r + 0.2, L]]);

    // Puerta en arco: enjutas, recerco gris y hoja de madera oscura.
    const arco = new THREE.Shape().moveTo(-r, 0).lineTo(-r, r).lineTo(r, r).lineTo(r, 0).absarc(0, 0, r, 0, Math.PI, false);
    mate.add(new THREE.ShapeGeometry(arco, 14), ROSA, [px, py, 0]);
    const cerco = new THREE.Shape().absarc(0, 0, r + 0.2, 0, Math.PI, false).lineTo(-r, 0).absarc(0, 0, r, Math.PI, 0, true);
    mate.add(new THREE.ExtrudeGeometry(cerco, { depth: 0.06, bevelEnabled: false, curveSegments: 14 }), '#a9a8a4', [px, py, 0]);
    for (const s of [-1, 1]) {
      mate.box('#a9a8a4', [0.2, py - B, 0.06], [px + s * (r + 0.1), (py + B) / 2, 0.03]);
      mate.quad('#a9a8a4', 0.2, py - B, [px + s * r, (py + B) / 2, -0.1], [0, (-s * Math.PI) / 2, 0]);
    }
    mate.box('#b9b8b3', [2 * r, 0.16 - B, 0.3], [px, (0.16 + B) / 2, -0.08]);
    brillo.quad('#3d261a', 2 * r + 0.6, py + r + 0.1, // más ancha que el hueco: que no se vea el interior de lado
      [px, (py + r + 0.16) / 2, -0.2]);
    for (const x of [-0.26, 0.26]) for (const y of [0.6, 1.3, 2]) brillo.box('#4f3323', [0.36, 0.55, 0.02], [px + x, y, -0.19]);
    put(placa([px + r + 0.32, px + r + 0.54, 1.85, 2.02], 0.012), numero('2'), false);

    // Balcones y farol.
    for (const [x0, x1] of altas) {
      const a = x0 - 0.22, b = x1 + 0.22, f = 0.5;
      mate.box('#d9a48e', [b - a, 0.16, f], [(a + b) / 2, 5.66, f / 2]);
      baranda(brillo, [a + 0.03, 5.74, f - 0.04], [b - 0.03, 5.74, f - 0.04], 0.95);
      for (const x of [a + 0.03, b - 0.03]) baranda(brillo, [x, 5.74, 0], [x, 5.74, f - 0.04], 0.95);
    }
    brillo.box(HIERRO, [0.03, 0.03, 0.55], [4.6, 3.75, 0.28]);
    brillo.box('#3c4146', [0.24, 0.34, 0.24], [4.6, 3.98, 0.55]);
    brillo.box(HIERRO, [0.32, 0.05, 0.32], [4.6, 4.17, 0.55]);
    mate.box('#2b2c2e', [L, 0.02, 0.02], [L / 2, 5.3, 0.03]);
    put(enMetros(zocalo.done()), granito());
    cerrar(put, mate, brillo);
    return group;
  },
};

/** Los dos paños cortos del chaflán. */
const chaflan = (at: [number, number]): Fachada => ({
  at, radio: 0.4,
  build(w) {
    const { L, B, T, group, put } = marco(w, 0.4);
    const mate = merge(), zocalo = merge();
    pared(mate, ROSA, L, B, T, []);
    vestir(mate, zocalo, L, B, T, 0.5, [[0, L]]);
    put(enMetros(zocalo.done()), granito());
    put(mate.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    return group;
  },
});

/** La medianera sin enlucir de la casa rosa, que asoma por encima de la tienda. */
const medianera: Fachada = {
  at: [145.13, 31.88], pisos: 3,
  build(w: Pared) {
    const { L, B, T, group, put } = marco(w, 1);
    const m = merge();
    pared(m, '#ffffff', L, B, T, []);
    put(enMetros(m.done()), rojo());
    return group;
  },
};

export const VECINAS: Fachada[] = [bajo24, alto24, frenteRosa, ladoRosa, chaflan([129.05, 35.98]), chaflan([128.3, 35.13]), medianera];
