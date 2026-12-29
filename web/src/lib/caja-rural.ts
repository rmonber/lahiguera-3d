/** Caja Rural de Jaén, avenida de Andalucía, 53, con la casa del 51 y el edificio de ladrillo de la esquina con Pío XII.
 *  Mandan las capturas que pasó el mantenedor (octubre y diciembre de 2026); el lado de Pío XII, que casi no se ve en ellas, sale
 *  de la foto de fachada del Catastro. Medidas a ojo, en coordenadas de cada pared (ver fachada.ts). La espiga es un dibujo
 *  aproximado. Que los rótulos luzcan de noche es supuesto. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aparejo, azar, baranda, cerrar, enMetros, HIERRO, hueco, lienzo, marco, material, numero, pared, placa, reja, unico, type Piezas, type Rect } from './fachada';
import { merge, type V } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

const VERDE = '#0d6b5a', GRIS = '#4a4d55', CREMA = '#ecd0a2', SILLAR = '#d3c3a4', BLANCO = '#f2f1ed';
const ladrillo = unico(() => material(aparejo([196, 126, 104], '#c9a797', 14)));
/** Revoco con grano: lo tiñe el color de cada pieza. */
const revoco = unico(() => {
  const m = material(lienzo(256, 256, (c) => {
    c.fillStyle = '#e9e7e3'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) { c.fillStyle = i % 3 ? 'rgba(70,62,54,.2)' : 'rgba(255,255,255,.55)'; c.fillRect(azar(i) * 256, azar(i + 7000) * 256, 2, 2); }
  }));
  m.vertexColors = true;
  return m;
});
const teja = unico(() => material(lienzo(128, 128, (c) => {
  for (let x = 0; x < 5; x++) {
    const g = c.createLinearGradient(x * 25.6, 0, (x + 1) * 25.6, 0);
    g.addColorStop(0, '#6d5140'); g.addColorStop(0.5, '#ad8465'); g.addColorStop(1, '#6d5140');
    c.fillStyle = g; c.fillRect(x * 25.6, 0, 25.6, 128);
  }
  c.fillStyle = 'rgba(50,35,25,.35)'; for (let y = 0; y < 128; y += 43) c.fillRect(0, y, 128, 4);
})));

/** La espiga de tres puntas, en un cuadro de lado `k` centrado en x, con la punta en y. */
function espiga(c: CanvasRenderingContext2D, x: number, y: number, k: number, fondo: string) {
  c.save(); c.translate(x, y); c.scale(k / 527, k / 527); c.translate(-446, -612);
  c.fillStyle = '#fbcf1c';
  c.beginPath(); c.moveTo(391, 612); c.lineTo(447, 670); c.lineTo(502, 612); c.lineTo(502, 840); c.lineTo(446, 890); c.lineTo(391, 840); c.fill();
  c.beginPath(); c.moveTo(183, 776); c.lineTo(258, 776); c.lineTo(258, 700); c.lineTo(400, 842); c.quadraticCurveTo(482, 915, 500, 1034);
  c.lineTo(393, 1034); c.quadraticCurveTo(375, 960, 183, 776); c.fill();
  c.beginPath(); c.moveTo(710, 776); c.lineTo(633, 776); c.lineTo(633, 700); c.lineTo(462, 872); c.lineTo(484, 1034); c.lineTo(500, 1034); c.quadraticCurveTo(515, 950, 710, 776); c.fill();
  c.strokeStyle = fondo; c.lineWidth = 21;
  for (const [a, b, d, e, f, g] of [[335, 885, 414, 950, 427, 1034], [380, 855, 458, 930, 471, 1034], [470, 905, 490, 875, 520, 850], [492, 955, 512, 915, 552, 885]]) {
    c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(d, e, f, g); c.stroke();
  }
  c.lineWidth = 22; // granos
  for (const y of [690, 742, 815]) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(447 + s * 23, y - 14); c.lineTo(447 + s * 23, y + 26); c.stroke(); }
  for (const s of [-1, 1]) for (const d of [0, 42, 84]) {
    const px = 446 + s * (182 - d), py = 768 + d;
    c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * 4, py + 30); c.stroke();
    c.beginPath(); c.moveTo(px + s * 34, py + 40); c.lineTo(px + s * 4, py + 44); c.stroke();
  }
  c.restore();
}
const letra = (px: number) => `900 ${px}px Rockwell, "Roboto Slab", Georgia, serif`;
const rotulo = () => lienzo(1024, 184, (c) => {
  c.fillStyle = VERDE; c.fillRect(0, 0, 1024, 184);
  espiga(c, 120, 38, 128, VERDE);
  c.fillStyle = '#f6f6f2'; c.font = letra(86); c.textBaseline = 'alphabetic'; c.fillText('CAJA RURAL JAÉN', 214, 126, 780);
});
const vertical = () => lienzo(192, 1024, (c) => {
  c.fillStyle = VERDE; c.fillRect(0, 0, 192, 1024); c.strokeStyle = '#3f8f7c'; c.lineWidth = 8; c.strokeRect(4, 4, 184, 1016);
  espiga(c, 96, 42, 134, VERDE);
  c.fillStyle = '#f6f6f2'; c.font = letra(92); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  [...'CAJA RURAL'].forEach((l, i) => c.fillText(l, 96, 262 + i * 79 - (i > 4 ? 22 : 0)));
});
const cuadrado = () => lienzo(224, 224, (c) => {
  c.fillStyle = VERDE; c.fillRect(0, 0, 224, 224);
  espiga(c, 112, 34, 112, VERDE);
  c.fillStyle = '#f6f6f2'; c.font = letra(31); c.textAlign = 'center'; c.fillText('CAJA RURAL', 112, 178, 200);
});
/** Prohibido girar a la izquierda. */
const senal = () => lienzo(192, 192, (c) => {
  c.fillStyle = '#a92f33'; c.beginPath(); c.arc(96, 96, 96, 0, 7); c.fill();
  c.fillStyle = '#f1f0ee'; c.beginPath(); c.arc(96, 96, 72, 0, 7); c.fill();
  c.strokeStyle = '#2a2b2d'; c.lineWidth = 18; c.beginPath(); c.moveTo(118, 146); c.lineTo(118, 78); c.lineTo(76, 78); c.stroke();
  c.fillStyle = '#2a2b2d'; c.beginPath(); c.moveTo(78, 54); c.lineTo(78, 102); c.lineTo(46, 78); c.fill();
  c.strokeStyle = '#a92f33'; c.lineWidth = 17; c.beginPath(); c.moveTo(45, 45); c.lineTo(147, 147); c.stroke();
});

const noche: THREE.MeshLambertMaterial[] = [];
function luminoso(map: THREE.Texture) {
  const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 });
  noche.push(m);
  return m;
}
/** Las dos caras de un cartel que sale de la pared. */
const caras = (x: number, y: number, z: number, h: number, w: number, grueso: number) =>
  mergeGeometries([-1, 1].map((s) => new THREE.PlaneGeometry(w, h).rotateY((s * Math.PI) / 2).translate(x + s * (grueso / 2 + 0.004), y, z)))!;

const caja: Fachada = {
  at: [148.15, -29.43], tono: '#c3b8a9',
  night(k) { for (const m of noche) m.emissiveIntensity = k; },
  build(w) {
    const { L, B, T, group, put, suelo, luz } = marco(w, 2.1);
    const mate = merge(), brillo = merge(), muro = merge(), verde = merge();
    const local: Rect = [0.5, 2.82, B, 2.62], ventana: Rect = [0.98, 2.82, 4.2, 5.8], HORM = '#c0b3a4';

    // Paño con su hastial y el ojo redondo, por el que se ve el cielo.
    const alero = Math.max(T, 6.4), pico = alero + 1.45, cx = L * 0.5;
    const s = new THREE.Shape().moveTo(0, 2.75).lineTo(L, 2.75).lineTo(L, alero).lineTo(cx, pico).lineTo(0, alero).closePath();
    s.holes.push(new THREE.Path().moveTo(ventana[0], ventana[2]).lineTo(ventana[1], ventana[2]).lineTo(ventana[1], ventana[3]).lineTo(ventana[0], ventana[3]).closePath(),
      new THREE.Path().absarc(cx, pico - 0.72, 0.25, 0, Math.PI * 2, false));
    muro.add(new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 20 }), HORM, [0, 0, -0.22]);
    for (const [q, r] of [[0, cx], [L, cx]]) {
      const largo = Math.hypot(cx, pico - alero);
      mate.box('#8f877c', [largo + 0.05, 0.05, 0.3], [(q + r) / 2, (alero + pico) / 2 + 0.02, -0.1], [0, 0, (q ? -1 : 1) * Math.atan2(pico - alero, cx)]);
    }
    for (const [x0, x1] of [[0, ventana[0]], [ventana[1], L]]) mate.box('#8f877c', [x1 - x0, 0.025, 0.01], [(x0 + x1) / 2, 5.55, 0.004]);

    // Local: machones claros, reja y puerta de hierro gris con una hoja abierta.
    for (const [x0, x1] of [[0, local[0]], [local[1], L]]) muro.box('#eadcc0', [x1 - x0, 2.75 - B, 0.3], [(x0 + x1) / 2, (2.75 + B) / 2, -0.13]);
    muro.box('#eadcc0', [local[1] - local[0], 0.14, 0.3], [(local[0] + local[1]) / 2, 2.69, -0.13]);
    const F = 0.28, p0 = 1.34, alto = 2.62;
    mate.box('#d9c7a6', [p0 - local[0], 0.34 - B, 0.42], [(local[0] + p0) / 2, (0.34 + B) / 2, -0.1]);
    mate.box('#cbbfa8', [local[1] - p0, 0.08 - B, 0.36], [(p0 + local[1]) / 2, (0.08 + B) / 2, -0.12]);
    const vidrio = new THREE.MeshLambertMaterial({ color: '#39434d' });
    vidrio.userData.luz = 'vidrio';
    put(placa([local[0], local[1], 0.08, alto], -F - 0.06), vidrio, false);
    const marcoG = (x0: number, x1: number, y0: number, y1: number, g: number, z = -F) => {
      for (const x of [x0 + g / 2, x1 - g / 2]) brillo.box(GRIS, [g, y1 - y0, 0.06], [x, (y0 + y1) / 2, z]);
      for (const y of [y0 + g / 2, y1 - g / 2]) brillo.box(GRIS, [x1 - x0, g, 0.06], [(x0 + x1) / 2, y, z]);
    };
    marcoG(local[0], p0, 0.34, alto, 0.08);
    brillo.box(GRIS, [p0 - local[0], 0.55, 0.05], [(local[0] + p0) / 2, 0.66, -F]);
    brillo.box('#5a5e66', [0.5, 0.32, 0.02], [(local[0] + p0) / 2, 0.66, -F + 0.035]);
    for (let i = 1; i < 6; i++) brillo.box('#3b3e45', [0.02, 1.7, 0.02], [local[0] + 0.05 + i * 0.125, 1.75, -F + 0.05]);
    for (const y of [1.25, 2.15]) brillo.box('#3b3e45', [0.7, 0.025, 0.025], [(local[0] + p0) / 2, y, -F + 0.05]);
    marcoG(p0, local[1], 0.08, alto, 0.09);
    brillo.box(GRIS, [local[1] - p0, 0.07, 0.06], [(p0 + local[1]) / 2, 2.36, -F]);
    marcoG(2.24, local[1], 0.1, 2.36, 0.07, -F + 0.02);
    for (const y of [0.62, 1.15, 1.78]) brillo.box(GRIS, [0.55, 0.06, 0.05], [2.52, y, -F + 0.02]);
    mate.box('#2f9ac0', [0.4, 0.2, 0.01], [2.52, 1.55, -F + 0.06]);
    mate.quad('#15171a', 0.75, 2.22, [1.83, 1.22, -F - 0.03]); // el paso, a oscuras
    for (const y of [0.16, 0.7, 1.25, 1.8, 2.3]) brillo.box('#3a3d44', [0.05, 0.07, 0.68], [1.46, y, -F - 0.28]);
    for (const z of [-F - 0.03, -F - 0.6]) brillo.box('#3a3d44', [0.05, 2.2, 0.06], [1.46, 1.22, z]);

    // Rótulo y los dos carteles que salen de la pared.
    const c: Rect = [0.03, L - 0.02, 2.78, 3.4];
    verde.box(VERDE, [c[1] - c[0], c[3] - c[2], 0.16], [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0.08]);
    verde.box('#1f8a5e', [c[1] - c[0] + 0.06, 0.06, 0.26], [(c[0] + c[1]) / 2, c[3] + 0.03, 0.13]);
    put(placa(c, 0.165), luminoso(rotulo()), false);
    luz(L / 2, 3.1, 0.6, '#12d69a');
    luz(0.22, 5.4, 0.9, '#5fe0a0', 0.5);
    verde.box('#1f7a5c', [0.16, 3.1, 0.6], [0.22, 5.75, 0.78]);
    put(caras(0.22, 5.75, 0.78, 3.06, 0.57, 0.16), luminoso(vertical()), false);
    for (const y of [4.75, 6.05]) brillo.box('#1f5a45', [0.05, 0.05, 0.5], [0.22, y, 0.25]);
    verde.box('#1f7a5c', [0.16, 0.7, 0.62], [0.62, 3.86, 0.44]);
    put(caras(0.62, 3.86, 0.44, 0.67, 0.59, 0.16), luminoso(cuadrado()), false);

    // Ventanal de aluminio marrón con visillos.
    const [v0, v1, u0, u1] = ventana, BRONCE = '#5b4a3c';
    const visillo = lienzo(256, 128, (k) => { for (let x = 0; x < 256; x++) { const q = 196 + Math.round(26 * Math.sin(x * 0.55) + 14 * Math.sin(x * 0.21)); k.fillStyle = `rgb(${q},${q - 3},${q - 10})`; k.fillRect(x, 0, 1, 128); } });
    const tela = new THREE.MeshLambertMaterial({ map: visillo });
    tela.userData.luz = 'vidrio';
    put(placa(ventana, -0.17), tela, false);
    for (const x of [v0 + 0.03, v1 - 0.03]) brillo.box(BRONCE, [0.06, u1 - u0, 0.06], [x, (u0 + u1) / 2, -0.12]);
    for (const y of [u0 + 0.03, u0 + 0.42, u1 - 0.03]) brillo.box(BRONCE, [v1 - v0, 0.06, 0.06], [(v0 + v1) / 2, y, -0.12]);
    brillo.box(BRONCE, [0.07, u1 - u0, 0.06], [(v0 + v1) / 2, (u0 + u1) / 2, -0.12]);
    for (const k of [0.25, 0.75]) brillo.box(BRONCE, [0.04, u1 - u0 - 0.42, 0.05], [v0 + (v1 - v0) * k, (u0 + 0.42 + u1) / 2, -0.12]);
    mate.box('#a89c8d', [v1 - v0 + 0.1, 0.05, 0.1], [(v0 + v1) / 2, u0 - 0.02, 0.02]);

    // Alarma, cajas y cables.
    mate.box('#eceae4', [0.26, 0.2, 0.1], [3, 3.66, 0.05]);
    mate.box('#b9423c', [0.2, 0.04, 0.01], [3, 3.7, 0.105]);
    mate.box('#d9d6cd', [0.2, 0.36, 0.14], [3.18, 4.2, 0.07]);
    mate.box('#d3c9b6', [0.24, 0.38, 0.12], [0.2, 2.52, 0.08]);
    for (const [y, z] of [[3.5, 0.05], [3.54, 0.08], [3.58, 0.05]]) mate.box('#242526', [L, 0.022, 0.022], [L / 2, y, z]);

    // Acera de baldosa gris delante de los tres edificios, con su bordillo.
    const a0 = -5.05, a1 = L + 5.4, ancho = 2.2, acera = new THREE.PlaneGeometry(a1 - a0, ancho, 28, 5).rotateX(-Math.PI / 2).translate((a0 + a1) / 2, 0, ancho / 2);
    const pos = acera.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setY(i, suelo(pos.getX(i), pos.getZ(i)) + 0.05);
    acera.computeVertexNormals();
    put(enMetros(acera), material(lienzo(128, 128, (k) => {
      k.fillStyle = '#8b8781'; k.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 9; i++) { k.fillStyle = ['#a39e97', '#aaa59d', '#9b968f'][Math.floor(azar(i + 90) * 3)]; k.fillRect((i % 3) * 42.7 + 1, Math.floor(i / 3) * 42.7 + 1, 40.7, 40.7); }
    })), false);
    for (let i = 0, n = 14, d = (a1 - a0) / n; i < n; i++) { // a tramos, para seguir la cuesta
      const x = a0 + d * i, y = suelo(x, ancho), q = suelo(x + d, ancho);
      mate.box('#c4c0b8', [Math.hypot(d, q - y), 0.2, 0.14], [x + d / 2, (y + q) / 2 - 0.045, ancho + 0.05], [0, 0, Math.atan2(q - y, d)]);
    }

    // Bolardos del borde de la acera.
    for (const x of [-2.2, 0.1, 2.4]) {
      const y = suelo(x, 1.95);
      brillo.box('#2d3033', [0.11, 0.92, 0.11], [x, y + 0.46, 1.95]);
      brillo.box('#b9bdbf', [0.115, 0.04, 0.115], [x, y + 0.78, 1.95]);
    }
    put(enMetros(muro.done()), revoco());
    put(verde.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'plastico'));
    cerrar(put, mate, brillo);
    return group;
  },
};

/** La casa blanca del 51. */
const casa51: Fachada = {
  at: [152.35, -28.5], tono: BLANCO,
  arboles: [153.3, -26.3],
  top: (height) => height(152.4, -28) + 5.65,
  build(w) {
    const { L, B, T, group, put } = marco(w, 3.7);
    const mate = merge(), brillo = merge();
    const puerta: Rect = [3, 4.4, B, 2.3], balcon: Rect = [2.3, 3.42, 3.05, 5.05], ventana: Rect = [0.95, 2.1, 1.05, 2.3];
    pared(mate, BLANCO, L, B, T, [puerta, balcon, ventana]);
    for (const h of [balcon, ventana]) hueco(mate, brillo, h, '#dedcd5', '#b8733c', 1);
    reja(brillo, [ventana[0] - 0.04, ventana[1] + 0.04, ventana[2] - 0.04, ventana[3] + 0.04]);
    for (const [x0, x1] of [[0, puerta[0]], [puerta[1], L]]) {
      const y1 = x0 < 1 ? 1.02 : 1.05;
      mate.box('#a39c94', [x1 - x0, y1 - B, 0.04], [(x0 + x1) / 2, (y1 + B) / 2, 0.02]);
      mate.box('#8b857e', [x1 - x0, 0.04, 0.06], [(x0 + x1) / 2, y1 + 0.02, 0.03]);
    }
    // Puerta de dos hojas con cuarterones.
    const pm = (puerta[0] + puerta[1]) / 2, pw = puerta[1] - puerta[0];
    for (const [x, s] of [[puerta[0], 1], [puerta[1], -1]]) mate.quad('#cfccc4', 0.2, puerta[3] - B, [x, (puerta[3] + B) / 2, -0.1], [0, (s * Math.PI) / 2, 0]);
    mate.quad('#cfccc4', pw, 0.2, [pm, puerta[3], -0.1], [Math.PI / 2, 0, 0]);
    mate.box('#a9927a', [pw, 0.08 - B, 0.24], [pm, (0.08 + B) / 2, -0.08]);
    brillo.quad('#a8682c', pw, puerta[3] - 0.08, [pm, (puerta[3] + 0.08) / 2, -0.18]);
    for (const s of [-1, 1]) for (const [y, h] of [[0.45, 0.5], [1.05, 0.45], [1.8, 0.75]]) brillo.box('#bd7a38', [0.5, h, 0.025], [pm + s * 0.34, y, -0.17]);
    brillo.box('#5a3515', [0.02, 2.2, 0.03], [pm, 1.18, -0.165]);
    for (const s of [-1, 1]) brillo.box('#d9b65c', [0.14, 0.03, 0.04], [pm + s * 0.34, 1.32, -0.14]);
    // Balcón.
    const b0 = 1.8, b1 = 3.78, f = 0.55;
    mate.box('#e6e3db', [b1 - b0, 0.13, f], [(b0 + b1) / 2, 2.97, f / 2]);
    baranda(brillo, [b0 + 0.03, 3.04, f - 0.03], [b1 - 0.03, 3.04, f - 0.03], 0.98);
    for (const x of [b0 + 0.03, b1 - 0.03]) baranda(brillo, [x, 3.04, 0], [x, 3.04, f - 0.03], 0.98);
    // Placa, contadores, buzón, canalón y cables.
    put(placa([2.44, 2.62, 2.62, 2.75], 0.012), numero('51'), false);
    mate.box('#eeece6', [0.24, 0.28, 0.05], [2.65, 1.85, 0.025]);
    mate.box('#e3e1da', [0.16, 0.2, 0.09], [3, 2.52, 0.045]);
    brillo.box('#2a2d31', [0.24, 0.32, 0.1], [4.68, 1.76, 0.05]);
    mate.box('#c8c4bd', [0.44, 0.36, 0.02], [4.77, 0.6, 0.05]);
    mate.box('#f3f2ee', [L, 0.14, 0.16], [L / 2, T - 0.05, 0.08]);
    for (const [y, z] of [[2.72, 0.02], [5.2, 0.03], [5.24, 0.05]]) mate.box('#c9c8c3', [L, 0.018, 0.018], [L / 2, y, z]);
    cerrar(put, mate, brillo);
    return group;
  },
};

// Edificio de ladrillo: dos plantas voladas sobre la baja. SALE hacia la avenida, LADO hacia Pío XII.
const SALE = 0.85, LADO = 0.6, V0 = 2.95, PISOS = [3.15, 6.45] as const, R = 0.62;
/** Arco de herradura: más estrecho en las jambas que en el círculo. */
function herradura(x: number, pie: number) {
  const y = pie + 2.05, g = 0.68;
  return new THREE.Path().moveTo(x - R * Math.cos(g), pie).lineTo(x + R * Math.cos(g), pie).lineTo(x + R * Math.cos(g), y - R * Math.sin(g))
    .absarc(x, y, R, -g, Math.PI + g, false).lineTo(x - R * Math.cos(g), pie);
}
const recto = ([x0, x1, y0, y1]: Rect) => new THREE.Path().moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1).lineTo(x0, y1).closePath();
/** Ventana alta entre pilastras, con dintel oscuro, persiana y su barandilla. */
function alta(mate: Piezas, brillo: Piezas, h: Rect, z: number) {
  hueco(mate, brillo, h, '#8c4a3a', '#ddd0ad', 0.82, z);
  brillo.box('#35302f', [h[1] - h[0], 0.24, 0.1], [(h[0] + h[1]) / 2, h[3] - 0.12, z - 0.04]);
  baranda(brillo, [h[0], h[2] + 0.02, z - 0.03], [h[1], h[2] + 0.02, z - 0.03], 0.95);
}
/** Lo de abajo, igual en las dos calles: enfoscado crema y zócalo de piedra. */
function bajo(mate: Piezas, x0: number, x1: number, B: number) {
  mate.box(SILLAR, [x1 - x0, 1.35 - B, 0.05], [(x0 + x1) / 2, (1.35 + B) / 2, 0.025]);
  mate.box('#bfae8e', [x1 - x0, 0.04, 0.07], [(x0 + x1) / 2, 1.37, 0.035]);
  for (const y of [0.45, 0.9]) mate.box('#b5a585', [x1 - x0, 0.012, 0.01], [(x0 + x1) / 2, y, 0.052]);
  for (let i = 0, x = x0 + 0.5; x < x1; x += 0.45, i++) mate.box('#b5a585', [0.012, 0.45, 0.01], [x, [0.225, 0.675, 1.125][i % 3], 0.052]);
}
function ventanaBaja(mate: Piezas, brillo: Piezas, h: Rect) {
  hueco(mate, brillo, h, '#d9c096', '#d8cfb4', 0.95);
  for (const x of [h[0] - 0.06, h[1] + 0.06]) mate.box('#cdbd9c', [0.12, h[3] - h[2] + 0.2, 0.04], [x, (h[2] + h[3]) / 2, 0.02]);
  mate.box('#cdbd9c', [h[1] - h[0], 0.12, 0.04], [(h[0] + h[1]) / 2, h[3] + 0.06, 0.02]);
  reja(brillo, [h[0] - 0.05, h[1] + 0.05, h[2], h[3]], 0.12);
}

const esquina: Fachada = {
  at: [143.78, -30.38], terraza: true, tono: BLANCO,
  build(w) {
    const { L, B, T, group, put, loc, suelo } = marco(w, 2.7);
    const mate = merge(), brillo = merge(), obra = merge(), X1 = L + LADO, AX = 4.75;
    const baja: Rect = [1.65, 2.95, 1.42, 2.7];
    pared(mate, CREMA, L, B, V0, [baja]);
    bajo(mate, 0, L, B);
    ventanaBaja(mate, brillo, baja);

    // Cuerpo volado.
    const cara = new THREE.Shape().moveTo(0, V0).lineTo(X1, V0).lineTo(X1, T).lineTo(0, T).closePath();
    for (const y of PISOS)
      for (const x of [0.42, 1.28]) {
        const h: Rect = [x, x + 0.66, y, y + 2.45];
        cara.holes.push(recto(h));
        alta(mate, brillo, h, SALE);
      }
    for (const y of PISOS) cara.holes.push(herradura(AX, y));
    obra.add(new THREE.ShapeGeometry(cara, 20), '#ffffff', [0, 0, SALE]);
    obra.quad('#ffffff', SALE, T - V0, [0, (T + V0) / 2, SALE / 2], [0, -Math.PI / 2, 0]);
    for (const x of [0.3, 1.18, 2.06]) obra.box('#ffffff', [0.09, T - V0 - 0.5, 0.05], [x, (T + V0) / 2 - 0.15, SALE + 0.02]);
    for (const [i, y] of [T - 0.12, T - 0.26].entries()) obra.box('#ffffff', [X1 + 0.1, 0.12, 0.18 - i * 0.08], [X1 / 2, y, SALE + 0.05]);
    mate.quad('#e3c79a', X1, SALE, [X1 / 2, V0, SALE / 2], [Math.PI / 2, 0, 0]);

    // Galerías de la esquina, abiertas a las dos calles.
    const g0 = 3.95, gz = -1.4;
    for (const [i, y] of PISOS.entries()) {
      const techo = i ? T - 0.15 : PISOS[1] - 0.2, h = techo - y, xm = (g0 + X1) / 2, zm = (gz + SALE) / 2;
      mate.quad('#e7cda0', X1 - g0, h, [xm, y + h / 2, gz]);
      mate.quad('#e7cda0', SALE - gz, h, [g0, y + h / 2, zm], [0, Math.PI / 2, 0]);
      mate.quad('#9b5a43', X1 - g0, SALE - gz, [xm, y, zm], [-Math.PI / 2, 0, 0]);
      mate.quad('#efe2c6', X1 - g0, SALE - gz, [xm, techo, zm], [Math.PI / 2, 0, 0]);
      brillo.box('#4a3527', [0.95, 2.1, 0.04], [xm - 0.2, y + 1.07, gz + 0.03]);
      const j = R * Math.cos(0.68);
      baranda(brillo, [AX - j, y, SALE - 0.06], [AX + j, y, SALE - 0.06], 1);
    }

    // Tejado a tres aguas, con el alero sobre las dos calles.
    const D = loc(145.25, -54.15), E = loc(150.7, -53.1), alto = 1.05, v = 0.22, y = T + 0.02;
    const e0: V = [-0.05, y, SALE + v], e1: V = [X1 + v, y, SALE + v], e2: V = [D.x + LADO + v, y, D.z], e3: V = [E.x, y, E.z];
    const c0: V = [X1 / 2, y + alto, -2], c1: V = [(D.x + E.x) / 2, y + alto, D.z];
    const tri = (...p: V[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); return g; };
    put(enMetros(tri(e0, e1, c0, e1, e2, c1, e1, c1, c0, e3, e0, c0, e3, c0, c1)), teja());
    const hastial = tri(e2, e3, c1);
    put(hastial, new THREE.MeshLambertMaterial({ color: BLANCO }));
    brillo.box('#6b4d3b', [X1 + v, 0.09, 0.05], [(X1 + v) / 2, y - 0.02, SALE + v]);
    mate.quad('#b06a52', X1 + v, v, [(X1 + v) / 2, y - 0.03, SALE + v / 2], [Math.PI / 2, 0, 0]);

    // Placa de la calle, cables y la señal de la acera.
    brillo.box(HIERRO, [0.5, 0.42, 0.02], [3.9, 2.4, 0.02]);
    mate.box('#efece4', [0.42, 0.32, 0.02], [3.9, 2.4, 0.035]);
    for (const [q, z] of [[2.86, 0.06], [2.89, 0.1], [2.84, 0.12]]) mate.box('#2b2724', [L, 0.025, 0.025], [L / 2, q, z]);
    const sx = 1.9, sz = 1.75, s0 = suelo(sx, sz);
    brillo.box('#a9adb0', [0.06, 2.45, 0.04], [sx, s0 + 1.22, sz]);
    put(new THREE.CircleGeometry(0.31, 28).translate(sx, s0 + 2.2, sz + 0.03), new THREE.MeshLambertMaterial({ map: senal() }), false);
    brillo.add(new THREE.CircleGeometry(0.31, 28), '#8f9396', [sx, s0 + 2.2, sz + 0.02], [0, Math.PI, 0]);
    put(enMetros(obra.done()), ladrillo());
    cerrar(put, mate, brillo);
    return group;
  },
};

const lateral: Fachada = {
  at: [143.18, -42.55],
  build(w) {
    const { L, B, T, group, put } = marco(w, 8.3);
    const mate = merge(), brillo = merge(), obra = merge(), AX = 0.5;
    const n0 = 7.2, n1 = 9.4, nm = (n0 + n1) / 2, nr = (n1 - n0) / 2, ny = 8; // el hueco alto del portal
    const bajas: Rect[] = [[2.1, 3.5, 1.42, 2.7], [11, 12.1, 1.42, 2.7], [13.6, 14.7, 1.42, 2.7], [16.2, 17.3, 1.42, 2.7]], puerta: Rect = [7.75, 8.85, B, 2.4], cochera: Rect = [19.3, 21.9, B, 2.5];
    pared(mate, CREMA, L, B, V0, [...bajas, puerta, cochera]);
    for (const [x0, x1] of [[0, puerta[0] - 0.12], [puerta[1] + 0.12, cochera[0]], [cochera[1], L]]) bajo(mate, x0, x1, B);
    for (const h of bajas) ventanaBaja(mate, brillo, h);
    hueco(mate, brillo, puerta, '#d9c096', '#3a2c24', 1);
    for (const x of [puerta[0] - 0.06, puerta[1] + 0.06]) mate.box('#cdbd9c', [0.12, 2.5 - B, 0.06], [x, (2.5 + B) / 2, 0.03]);
    hueco(mate, brillo, cochera, '#d9c096', '#5b4030', 1);
    put(placa([9.05, 9.23, 1.8, 1.94], 0.012), numero('5'), false);

    const cara = new THREE.Shape().moveTo(-SALE, V0).lineTo(n0, V0).lineTo(n0, ny).absarc(nm, ny, nr, Math.PI, 0, true).lineTo(n1, V0).lineTo(L, V0).lineTo(L, T).lineTo(-SALE, T).closePath();
    for (const y of PISOS) {
      for (const x of [4.2, 5.06, 11, 11.86, 15.2, 16.06, 19.6, 20.46]) {
        const h: Rect = [x, x + 0.66, y, y + 2.45];
        cara.holes.push(recto(h));
        alta(mate, brillo, h, LADO);
      }
      const chica: Rect = [13.6, 14, y + 0.9, y + 2.3], j = R * Math.cos(0.68);
      cara.holes.push(recto(chica), herradura(AX, y));
      hueco(mate, brillo, chica, '#8c4a3a', '#ddd0ad', 0.5, LADO);
      baranda(brillo, [AX - j, y, LADO - 0.06], [AX + j, y, LADO - 0.06], 1);
    }
    obra.add(new THREE.ShapeGeometry(cara, 20), '#ffffff', [0, 0, LADO]);
    obra.quad('#ffffff', LADO, T - V0, [L, (T + V0) / 2, LADO / 2], [0, Math.PI / 2, 0]);
    for (const [x, s] of [[n0, 1], [n1, -1]]) obra.quad('#ffffff', LADO, ny - V0, [x, (ny + V0) / 2, LADO / 2], [0, (s * Math.PI) / 2, 0]);
    const boveda = new THREE.CylinderGeometry(nr, nr, LADO, 18, 1, true, -Math.PI / 2, Math.PI); // el intradós
    boveda.scale(-1, 1, 1).rotateX(-Math.PI / 2);
    obra.add(boveda, '#ffffff', [nm, ny, LADO / 2]);
    for (const [i, y] of [T - 0.12, T - 0.26].entries()) obra.box('#ffffff', [L + SALE, 0.12, 0.18 - i * 0.08], [(L - SALE) / 2, y, LADO + 0.05]);
    mate.quad(CREMA, n1 - n0, T - V0 - 0.3, [nm, (T + V0) / 2 - 0.15, 0]);
    brillo.quad('#39434d', 0.8, 1.2, [nm, 5, 0.01]); brillo.quad('#39434d', 0.8, 1.1, [nm, 7.7, 0.01]);
    for (const [x0, x1] of [[-SALE, n0], [n1, L]]) mate.quad('#e3c79a', x1 - x0, LADO, [(x0 + x1) / 2, V0, LADO / 2], [Math.PI / 2, 0, 0]);
    brillo.box('#6b4d3b', [L + SALE, 0.09, 0.05], [(L - SALE) / 2, T, LADO + 0.22]);
    mate.quad('#b06a52', L + SALE, 0.22, [(L - SALE) / 2, T - 0.01, LADO + 0.11], [Math.PI / 2, 0, 0]);
    for (const [q, z] of [[2.86, 0.06], [2.89, 0.1]]) mate.box('#2b2724', [L, 0.025, 0.025], [L / 2, q, z]);
    put(enMetros(obra.done()), ladrillo());
    cerrar(put, mate, brillo);
    return group;
  },
};

export const CAJA_RURAL: Fachada[] = [caja, casa51, esquina, lateral];
