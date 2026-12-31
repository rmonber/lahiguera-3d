/** Panadería Hermanos Lijarcio (Blas de Otero, 12) y las casas de los dos lados, con las capturas que pasó el
 *  mantenedor (octubre de 2026). Medidas a ojo, en coordenadas de cada pared (ver fachada.ts).
 *  El azulejo del rótulo es un dibujo aproximado. Supuestos: el reparto de huecos de la casa larga del lado del 10
 *  más allá del primer balcón, que solo se ve de refilón. */
import * as THREE from 'three';
import { farolPared, ladrillo, tejas } from './cueva';
import { aparejo, azar, baranda, cerrar, enMetros, HIERRO, hueco, lienzo, marco, material, numero, pared, placa, reja, unico, type Piezas, type Rect } from './fachada';
import { merge } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

const CAL = '#f9f8f5', OCRE = '#e2a63f', PIEDRA = '#cdb18a', MADERA = '#5a3a26', TEJA = '#b98a5e';

// El ladrillo claro de la panadería, el azulejo azul (1 x 1 m, seis piezas) y el revoco ocre desconchado.
const claro = unico(() => material(aparejo([200, 166, 122], '#d8c8ac', 16)));
const azul = unico(() => pulir(material(lienzo(384, 384, (c) => {
  c.fillStyle = '#c9cddd'; c.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 36; i++) {
    const v = 0.82 + azar(i + 31) * 0.36;
    c.fillStyle = `rgb(${Math.round(38 * v)},${Math.round(52 * v)},${Math.round(140 * v)})`;
    c.fillRect((i % 6) * 64 + 2, Math.floor(i / 6) * 64 + 2, 60, 60);
  }
})), 'azulejo'));
const desconchado = unico(() => material(lienzo(512, 512, (c) => {
  c.fillStyle = '#ead6a4'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    c.fillStyle = ['rgba(176,128,86,.28)', 'rgba(248,240,214,.5)', 'rgba(150,130,100,.14)'][i % 3];
    c.beginPath(); c.ellipse(azar(i) * 512, azar(i + 700) * 512, 3 + azar(i + 40) * (i % 17 ? 14 : 44), 2 + azar(i + 90) * 16, azar(i) * 3, 0, 7); c.fill();
  }
})));
/** La tira de rombos de las pilastras. */
const rombos = unico(() => {
  const map = lienzo(64, 512, (c) => {
    c.fillStyle = '#f2efe6'; c.fillRect(0, 0, 64, 512);
    c.fillStyle = '#1f2c63';
    for (let i = 0; i < 8; i++) { const y = i * 64 + 32; c.beginPath(); c.moveTo(32, y - 31); c.lineTo(60, y); c.lineTo(32, y + 31); c.lineTo(4, y); c.fill(); }
  });
  return pulir(new THREE.MeshLambertMaterial({ map }), 'azulejo');
});
/** El rótulo de azulejos: «Desde 1930 · Panadería Hnos. Lijarcio Fernández», con sus dos cestas de pan. */
const rotulo = unico(() => {
  const map = lienzo(1024, 384, (c) => {
    const marcoR = (d: number) => {
      c.beginPath();
      c.moveTo(d, 96 + d); c.lineTo(330 + d, 96 + d); c.lineTo(330 + d, 50 + d); c.quadraticCurveTo(512, d - 14, 694 - d, 50 + d);
      c.lineTo(694 - d, 96 + d); c.lineTo(1024 - d, 96 + d); c.lineTo(1024 - d, 384 - d); c.lineTo(d, 384 - d); c.closePath();
    };
    c.fillStyle = '#f4f2ea'; marcoR(0); c.fill();
    c.strokeStyle = '#2c4a94'; c.lineWidth = 9; marcoR(8); c.stroke(); c.lineWidth = 4; marcoR(32); c.stroke();
    c.strokeStyle = '#d1a93f'; c.lineWidth = 9; c.setLineDash([22, 14]); marcoR(20); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(90,100,130,.18)'; c.lineWidth = 2;
    for (let x = 40; x < 1000; x += 48) { c.beginPath(); c.moveTo(x, 130); c.lineTo(x, 350); c.stroke(); }
    for (let y = 136; y < 350; y += 48) { c.beginPath(); c.moveTo(34, y); c.lineTo(990, y); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const t = (s: string, y: number, px: number, color: string, ancho: number) => { c.font = `700 ${px}px Georgia, serif`; c.fillStyle = color; c.fillText(s, 512, y, ancho); };
    t('DESDE', 74, 40, '#26365f', 200); t('1930', 126, 62, '#b23a32', 200);
    t('PANADERÍA', 220, 128, '#24427f', 620); t('HNOS. LIJARCIO FERNÁNDEZ', 312, 48, '#1f2f5c', 640);
    for (const x of [104, 920]) {
      c.fillStyle = '#cf9f68';
      for (const [dx, dy, g] of [[-34, -26, -0.5], [6, -48, 0.15], [40, -22, 0.6], [-4, -12, 0]]) { c.beginPath(); c.ellipse(x + dx, 232 + dy, 26, 46, g, 0, 7); c.fill(); }
      c.fillStyle = '#b88d33'; c.beginPath(); c.moveTo(x - 76, 222); c.lineTo(x + 76, 222); c.lineTo(x + 52, 318); c.lineTo(x - 52, 318); c.fill();
      c.strokeStyle = '#7d5c1d'; c.lineWidth = 4;
      for (let y = 236; y < 318; y += 16) { c.beginPath(); c.moveTo(x - 68, y); c.lineTo(x + 68, y); c.stroke(); }
    }
  });
  return pulir(new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 }), 'azulejo');
});
const persiana = unico(() => material(lienzo(8, 256, (c) => {
  c.fillStyle = '#8a5a35'; c.fillRect(0, 0, 8, 256);
  for (let y = 0; y < 256; y += 16) { c.fillStyle = '#5f3c22'; c.fillRect(0, y, 8, 4); c.fillStyle = '#a06e44'; c.fillRect(0, y + 5, 8, 4); }
})));

/** Figura plana de puntos (x, y), con su grueso hacia la calle desde `z`. */
function chapa(puntos: number[][], grueso: number, z = 0) {
  const s = new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: grueso, bevelEnabled: false }).translate(0, 0, z);
}
/** Cordón de ladrillo que sigue una línea de puntos. */
function cordon(m: Piezas, p: number[][], color: string, z = 0.05, r = 0.055) {
  for (let i = 1; i < p.length; i++) m.rod(color, [p[i - 1][0], p[i - 1][1], z], [p[i][0], p[i][1], z], r, 6);
}
/** Balcón de forja sobre su losa. */
function balcon(m: Piezas, b: Piezas, x0: number, x1: number, y: number, losa: string, f = 0.45) {
  m.box(losa, [x1 - x0 + 0.06, 0.12, f + 0.04], [(x0 + x1) / 2, y - 0.06, f / 2]);
  m.box(losa, [x1 - x0 - 0.16, 0.14, f * 0.6], [(x0 + x1) / 2, y - 0.19, f * 0.3]);
  baranda(b, [x0 + 0.04, y, f - 0.03], [x1 - 0.04, y, f - 0.03], 1);
  for (const q of [x0 + 0.04, x1 - 0.04]) baranda(b, [q, y, 0], [q, y, f - 0.03], 1);
}

// ---------- el 12, la panadería
const panaderia: Fachada = {
  at: [-292.98, -31.88], tono: CAL,
  top: (height) => height(-292.98, -31.88) + 4.7,
  bombillas: [[-294.95, -33.88]],
  build(w) {
    const { L, B, T, group, put, suelo } = marco(w, 4.18);
    const mate = merge(), brillo = merge(), ladri = merge(), ceramica = merge(), lamas = merge();
    const V: Rect = [0.8, 2.05, 0.75, 2.4], P: Rect = [3.4, 4.95, B, 2.55];
    pared(mate, CAL, L, B, T, [V, P]);

    // Ventana: recerco de ladrillo claro, persiana de madera y reja.
    for (const [x0, x1, y0, y1] of [[0.45, V[0], 0.55, 2.4], [V[1], 2.4, 0.55, 2.4], [0.4, 2.45, 2.4, 2.82], [V[0], V[1], 0.55, V[2]]] as Rect[])
      ladri.box('#ffffff', [x1 - x0, y1 - y0, 0.07], [(x0 + x1) / 2, (y0 + y1) / 2, 0.035]);
    ladri.box('#ffffff', [2.15, 0.09, 0.12], [1.425, 2.87, 0.06]);
    ladri.box('#ffffff', [2.05, 0.55 - B, 0.05], [1.425, (0.55 + B) / 2, 0.025]);
    hueco(mate, brillo, V, '#b99a76', '#000000', 0);
    lamas.quad('#ffffff', V[1] - V[0], V[3] - V[2], [(V[0] + V[1]) / 2, (V[2] + V[3]) / 2, -0.09]);
    reja(brillo, [V[0] - 0.08, V[1] + 0.08, V[2] - 0.05, V[3]], 0.13);
    put(placa([1.28, 1.56, 2.5, 2.72], 0.075), numero('12'), false);

    // Puerta con la persiana echada, dos pilastras ocres con sus rombos y el tejadillo.
    hueco(mate, brillo, [P[0], P[1], 0, P[3]], '#cf9436', '#000000', 0);
    lamas.quad('#ffffff', P[1] - P[0], P[3] - B, [(P[0] + P[1]) / 2, (P[3] + B) / 2, -0.08]);
    for (const [x0, x1] of [[3.02, 3.4], [4.95, 5.33]]) {
      const x = (x0 + x1) / 2;
      ladri.box('#ffffff', [x1 - x0 + 0.08, 0.42 - B, 0.2], [x, (0.42 + B) / 2, 0.1]);
      mate.box(OCRE, [x1 - x0, 1.75, 0.14], [x, 1.295, 0.07]);
      put(placa([x - 0.07, x + 0.07, 0.6, 2.0], 0.142), rombos(), false);
      for (let i = 0; i < 3; i++) ladri.box('#ffffff', [x1 - x0 + i * 0.07, 0.13, 0.17 + i * 0.045], [x, 2.23 + i * 0.13, (0.17 + i * 0.045) / 2]);
      mate.box(MADERA, [0.2, 0.2, 0.42], [x, 2.66, 0.21]);
    }
    mate.box(MADERA, [2.45, 0.16, 0.5], [4.18, 2.78, 0.25]);
    ladri.box('#ffffff', [2.5, 0.12, 0.54], [4.18, 2.92, 0.27]);
    mate.box(TEJA, [2.58, 0.08, 0.5], [4.18, 3.03, 0.25], [0.22, 0, 0]);
    for (let i = 0; i <= 11; i++) {
      const x = 2.95 + (i * 2.46) / 11;
      mate.rod(['#a9805a', '#bd9470', '#b0835c'][i % 3], [x, 3.17, 0], [x, 3.02, 0.6], 0.075, 6);
    }

    // El rótulo, la franja de azulejo azul y el remate curvo, por encima del alero.
    put(placa([0.75, 5.0, T - 1.42, T + 0.18], 0.025), rotulo(), false);
    const abajo = [[0, 0.05], [0.8, 0.05], [1.4, 0.02], [2.2, 0.27], [2.9, 0.34], [3.6, 0.27], [4.4, 0.02], [5, 0.05], [L, 0.05]].map(([x, y]) => [x, T + y]);
    const arriba = [[0, 0.5], [0.72, 0.5], [0.85, 0.78], [2.2, 0.94], [2.9, 1.02], [3.6, 0.94], [4.95, 0.78], [5.08, 0.5], [L, 0.5]].map(([x, y]) => [x, T + y]);
    const remate = [[0, 0.82], [0.55, 0.86], [0.75, 1.16], [2.2, 1.34], [2.9, 1.42], [3.6, 1.34], [5.05, 1.16], [5.25, 0.86], [L, 0.82]].map(([x, y]) => [x, T + y]);
    mate.add(chapa([[0, T], [L, T], ...[...remate].reverse()], 0.2, -0.2), CAL);
    ceramica.add(chapa([...abajo, ...[...arriba].reverse()], 0.02), '#ffffff');
    cordon(mate, abajo, PIEDRA); cordon(mate, arriba, PIEDRA); cordon(mate, remate, '#b08763', -0.06, 0.09);

    // Caja pequeña, cable y el farol de la medianera.
    mate.box('#ecebe7', [0.2, 0.3, 0.1], [5.48, 3.35, 0.05]);
    mate.rod('#d9d8d3', [5.6, 0.4, 0.02], [5.6, T - 0.1, 0.02], 0.012, 4);
    farolPared(brillo, put, 0.14, 3.35, 0.5);

    // Las baldosas con dibujo de delante de la puerta.
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 9; j++) {
        const x = 3.2 + j * 0.22, z = 0.22 + i * 0.22;
        mate.quad((i + j) % 2 ? '#8d7867' : '#d5c3a4', 0.2, 0.2, [x, suelo(x, z) + 0.025, z], [-Math.PI / 2, 0, 0]);
      }

    put(enMetros(ladri.done()), claro());
    put(enMetros(ceramica.done()), azul(), false);
    put(enMetros(lamas.done()), persiana(), false);
    cerrar(put, mate, brillo);
    return group;
  },
};
// ---------- la del lado suroeste: ladrillo visto, balcón y portada con pico
const izquierda: Fachada = {
  at: [-298.23, -35.6], tono: CAL,
  build(w) {
    const { L, B, T, group, put } = marco(w, 4);
    const mate = merge(), brillo = merge(), ladri = merge();
    const V: Rect = [1.55, 2.85, 0.55, 2.5], A: Rect = [1.6, 2.8, 3.35, 5.45], P: Rect = [5.0, 6.05, B, 2.45], R: Rect = [5.05, 6.0, 3.65, 5.3];
    pared(mate, CAL, L, B, T, [V, A, P, R]);
    const fila = (x0: number, x1: number, y0: number, y1: number, z = 0.07) => ladri.box('#ffffff', [x1 - x0, y1 - y0, z], [(x0 + x1) / 2, (y0 + y1) / 2, z / 2]);

    // Cuerpo de ladrillo de la ventana y el balcón.
    fila(1.1, V[0], B, 2.5); fila(V[1], 3.45, B, 2.5); fila(V[0], V[1], B, V[2]); fila(1.1, 3.45, 2.5, 3.0);
    for (let i = 0; i < 3; i++) fila(1.05 - i * 0.04, 3.5 + i * 0.04, 3.0 + i * 0.08, 3.08 + i * 0.08, 0.11 + i * 0.05);
    fila(1.15, A[0], 3.24, T - 0.15); fila(A[1], 3.35, 3.24, T - 0.15); fila(A[0], A[1], A[3], T - 0.15);
    for (const [h, baja] of [[V, 0], [A, 0.95]] as const) hueco(mate, brillo, h, '#a96d52', '#3d2c24', baja);
    reja(brillo, [V[0] - 0.05, V[1] + 0.05, V[2], V[3] + 0.05], 0.13);
    balcon(mate, brillo, 1.1, 3.4, 3.35, '#b06c50');
    // Las cintas de la reja de abajo.
    for (let i = 0; i < 26; i++) {
      const x = 1.6 + azar(i) * 1.2;
      mate.rod(['#6d7d3c', '#8b9a4e', '#aab060'][i % 3], [x, 0.55, 0.14], [x + (azar(i + 9) - 0.5) * 0.45, 0.7 + azar(i + 3) * 0.35, 0.24 + azar(i + 6) * 0.14], 0.012, 3);
    }

    // Franja blanca: contador, buzón, registro y un farolillo.
    mate.box('#eeede9', [0.2, 0.42, 0.09], [3.95, 1.45, 0.045]);
    brillo.box('#26282a', [0.2, 0.3, 0.08], [4.25, 1.45, 0.04]);
    mate.box('#c39a55', [0.3, 0.32, 0.04], [3.95, 0.8, 0.02]);
    brillo.rod(HIERRO, [4.05, 3.9, 0], [4.05, 4.0, 0.28], 0.012, 4);
    brillo.box(HIERRO, [0.18, 0.26, 0.18], [4.05, 3.85, 0.3]);

    // Portada de ladrillo, con cortina, dintel escalonado y la ventana de arriba.
    fila(4.6, P[0], B, 2.45, 0.12); fila(P[1], 6.55, B, 2.45, 0.12);
    fila(4.6, 6.55, 2.45, 2.75, 0.12);
    for (let i = 0; i < 3; i++) fila(4.55 - i * 0.03, 6.6 + i * 0.03, 2.75 + i * 0.1, 2.85 + i * 0.1, 0.14 + i * 0.04);
    fila(4.7, R[0], 3.05, R[3]); fila(R[1], 6.45, 3.05, R[3]); fila(R[0], R[1], 3.05, R[2]); fila(4.7, 6.45, R[3], T - 0.1);
    hueco(mate, brillo, [P[0], P[1], 0.15, P[3]], '#a96d52', '#000000', 0);
    for (let i = 0; i < 12; i++) mate.box(i % 2 ? '#e9e6dd' : '#d8d3c6', [(P[1] - P[0]) / 12, 2.25, 0.03], [P[0] + ((i + 0.5) * (P[1] - P[0])) / 12, 1.3, -0.07 + (i % 2) * 0.02]);
    fila(P[0], P[1], B, 0.15, 0.2);
    put(placa([5.4, 5.64, 2.5, 2.7], 0.13), numero('14'), false);
    hueco(mate, brillo, R, '#a96d52', '#3d2c24', 0.3);
    reja(brillo, [R[0] - 0.04, R[1] + 0.04, R[2], R[3]], 0.12);
    mate.box('#d8a84e', [0.9, 0.35, 0.03], [5.52, 3.35, 0.075]);

    // Remate: pico blanco escalonado con su medallón, y el pilar de ladrillo de la derecha.
    const pico = [[4.6, 0], [4.6, 0.45], [5.0, 0.55], [5.15, 0.95], [5.55, 1.15], [5.95, 0.95], [6.1, 0.55], [6.5, 0.45], [6.5, 0]].map(([x, y]) => [x, T + y]);
    mate.add(chapa(pico, 0.18, -0.16), CAL);
    cordon(mate, pico.slice(1, -1), '#b4684c', -0.04, 0.08);
    mate.add(new THREE.CircleGeometry(0.17, 16), '#cf9a3c', [5.55, T + 0.6, 0.03]);
    fila(6.62, L - 0.02, 0, T + 1.15, 0.1);
    fila(6.57, L, T + 1.15, T + 1.27, 0.16);

    // Alero de teja sobre la mitad del balcón.
    tejas(mate, 0, 4.5, T + 0.1, 0.38);
    put(enMetros(ladri.done()), ladrillo());
    cerrar(put, mate, brillo);
    return group;
  },
};

// ---------- la del lado noreste: la casa larga, ocre arriba y blanca abajo, con zócalo de piedra
const derecha: Fachada = {
  at: [-284.02, -25.6],
  build(w) {
    const { L, B, T, group, put } = marco(w, 2);
    const mate = merge(), brillo = merge(), revoco = merge();
    const medio = Math.min(2.85, T - 1.9), alto = Math.min(T - 0.3, medio + 1.75);
    const bajas = [1.9, 5.4, 9.2, 13.6].map((x): Rect => [x - 0.5, x + 0.5, 0.95, 2.3]), P: Rect = [10.9, 11.95, B, 2.35];
    const altas = [1.9, 5.4, 9.2, 13.6].map((x): Rect => [x - 0.48, x + 0.48, medio + 0.12, alto]);
    pared(revoco, '#ffffff', L, medio, T, altas);
    pared(mate, '#f1efe8', L, B, medio, [...bajas.map((h): Rect => [h[0], h[1], h[2], Math.min(h[3], medio)]), P]);

    for (const h of altas) { hueco(mate, brillo, h, '#e5d4ac', '#5b4332', 0.4); balcon(mate, brillo, h[0] - 0.16, h[1] + 0.16, medio + 0.1, '#d9c49a', 0.4); }
    for (const h of bajas) { hueco(mate, brillo, h, '#dedbd2', '#5b4332', 0.5); reja(brillo, [h[0] - 0.05, h[1] + 0.05, h[2] - 0.05, h[3] + 0.05], 0.12); }
    hueco(mate, brillo, [P[0], P[1], 0, P[3]], '#dedbd2', '#5b4332', 1);
    for (const [x0, x1] of [[0, P[0]], [P[1], L]]) {
      mate.box('#b7a07c', [x1 - x0, 0.72 - B, 0.05], [(x0 + x1) / 2, (0.72 + B) / 2, 0.025]);
      mate.box('#c9b592', [x1 - x0, 0.07, 0.08], [(x0 + x1) / 2, 0.75, 0.04]);
    }
    // Canalón, bocateja y los cables.
    tejas(mate, 0, L, T + 0.12, 0.3);
    mate.rod('#c9c8c2', [0, T - 0.04, 0.33], [L, T - 0.04, 0.33], 0.055, 7);
    mate.rod('#c9c8c2', [0.25, T - 0.04, 0.33], [0.25, T - 0.5, 0.06], 0.045, 6);
    for (const [y0, y1] of [[medio - 0.05, medio - 0.22], [medio - 0.22, medio - 0.05]]) brillo.rod('#33302c', [0.1 + (y0 < y1 ? L / 2 : 0), y0, 0.03], [L / 2 + (y0 < y1 ? L / 2 - 0.1 : 0), y1, 0.03], 0.012, 4);
    put(enMetros(revoco.done()), desconchado());
    cerrar(put, mate, brillo);
    return group;
  },
};

export const LIJARCIO: Fachada[] = [panaderia, izquierda, derecha];
