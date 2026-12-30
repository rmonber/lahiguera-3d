/** Taller Electromecánico, Cruz del Pozuelo, 15, con la casa de los arcos (parcela de la izquierda) y la tapia de la derecha.
 *  Mandan las capturas que pasó el mantenedor (octubre de 2026). Lo que apenas se ve en ellas (el ala del garaje y el largo de la
 *  tapia) sale de las fotos de fachada y los lindes del Catastro. Medidas a ojo, en coordenadas de cada pared (ver fachada.ts).
 *  Los carteles son dibujos propios aproximados. Son lonas impresas, no luminosos: de noche no alumbran. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aparejo, azar, baranda, cerrar, enMetros, hueco, lienzo, marco, material, pared, placa, reja, unico, type Piezas, type Rect } from './fachada';
import { merge, type V } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

type P = [number, number];
const BLANCO = '#efeeea', GRIS = '#5a616a', ROJO = '#b5212d', VERJA = '#29323a', MADERA = '#b57c38', NEGRO = '#1d1e20';
// Lindes del Catastro a lo largo de la calle: verja, nave y tapia.
const V0: P = [386.72, -173.33], V1: P = [397.46, -177.28], T0: P = [407.25, -180.95], T1: P = [419.29, -185.71], T2: P = [420.53, -178.05];

/** Obstáculo de una tapia o verja recta. */
export const tira = ([e, n]: P, [f, m]: P, g = 0.15) => {
  const L = Math.hypot(f - e, m - n), x = (-(m - n) / L) * g, y = ((f - e) / L) * g;
  return [e + x, n + y, f + x, m + y, f - x, m - y, e - x, n - y];
};
const ladrillo = unico(() => material(aparejo([176, 108, 80], '#a89684', 12)));
export const ladrilloVivo = unico(() => material(aparejo([178, 74, 52], '#9f8f82', 14)));
const laja = unico(() => material(lienzo(256, 256, (c) => {
  c.fillStyle = '#857a69'; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++)
    for (let x = y % 3 ? -30 : 0, i = 0; x < 256; i++) {
      const w = 34 + azar(y * 11 + i) * 60, t = Math.round(150 + azar(y * 7 + i * 3) * 45);
      c.fillStyle = `rgb(${t},${t - 13},${t - 36})`; c.fillRect(x + 1, y * 16 + 1, w - 2, 14); x += w;
    }
})));
const china = unico(() => material(lienzo(256, 256, (c) => {
  c.fillStyle = '#a8927a'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) { c.fillStyle = ['#c7b496', '#8b765f', '#bba588', '#77655a'][i % 4]; c.fillRect(azar(i) * 256, azar(i + 5000) * 256, 4, 3); }
})));
export const chapa = (color: string, raya: string) => (c: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number, paso: number) => {
  c.fillStyle = color; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let x = x0; x < x1; x += paso) { c.fillStyle = raya; c.fillRect(x, y0, 3, y1 - y0); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x + 3, y0, 3, y1 - y0); }
};

// ---------- carteles
function bandera(c: CanvasRenderingContext2D, x: number, y: number, k: number, s: number) {
  c.save(); c.translate(x, y); c.transform(s * k, s * k * 0.28, -s * k * 0.12, k, 0, 0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { c.fillStyle = (i + j) % 2 ? '#f4f5f7' : '#17181b'; c.fillRect(i * 12, j * 13 + Math.sin(i * 1.1) * 4, 12.4, 13.4); }
  c.restore();
}
/** El emblema: volante, tejadillo rojo, TALLER, ELECTROMECÁNICO y rueda. Centrado en x, de ancho `w`. */
function emblema(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const k = w / 400;
  c.save(); c.translate(x, y); c.scale(k, k); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#cf4a50';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 26, 14); c.lineTo(s * 48, 14); c.lineTo(s * 118, 52); c.lineTo(s * 26, 52); c.fill(); }
  c.strokeStyle = '#26282c'; c.lineWidth = 5; c.beginPath(); c.arc(0, 26, 21, 0, 7); c.moveTo(-20, 24); c.lineTo(20, 24); c.moveTo(0, 26); c.lineTo(0, 46); c.stroke();
  c.fillStyle = '#1f2125'; c.font = '900 74px "Arial Black", Impact, system-ui, sans-serif'; c.fillText('TALLER', 0, 112, 236);
  c.fillStyle = '#cc2f38'; c.font = '800 36px "Arial Narrow", system-ui, sans-serif'; c.fillText('ELECTROMECÁNICO', 0, 147, 236);
  c.fillStyle = '#85908f'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 116, 154); c.lineTo(s * 24, 154); c.lineTo(s * 30, 184); c.fill(); }
  c.fillStyle = '#26282c'; c.beginPath(); c.arc(0, 176, 23, 0, 7); c.fill();
  c.fillStyle = '#d5d9dd'; c.beginPath(); c.arc(0, 176, 15, 0, 7); c.fill();
  c.strokeStyle = '#4a4e54'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(0, 176); c.lineTo(Math.cos(i * 1.257) * 15, 176 + Math.sin(i * 1.257) * 15); c.stroke(); }
  bandera(c, -128, 60, 1.05, -1); bandera(c, 128, 60, 1.05, 1);
  c.restore();
}
/** El morro de un deportivo que entra por un borde: una silueta, no una marca. */
function coche(c: CanvasRenderingContext2D, x: number, y: number, k: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s * k, k);
  c.fillStyle = 'rgba(60,62,80,.35)'; c.beginPath(); c.ellipse(70, 236, 110, 12, 0, 0, 7); c.fill();
  const g = c.createLinearGradient(0, 0, 150, 220);
  g.addColorStop(0, '#2b2a40'); g.addColorStop(0.5, '#6a6590'); g.addColorStop(1, '#1f1f2e');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 20); c.quadraticCurveTo(70, 40, 108, 96); c.quadraticCurveTo(158, 130, 150, 182); c.lineTo(132, 232); c.lineTo(0, 214); c.fill();
  c.fillStyle = '#1b1c26'; c.beginPath(); c.moveTo(0, 28); c.quadraticCurveTo(52, 46, 84, 92); c.lineTo(0, 78); c.fill();
  c.beginPath(); c.moveTo(20, 196); c.lineTo(120, 186); c.lineTo(126, 220); c.lineTo(30, 210); c.fill();
  c.fillStyle = '#d9dcec'; c.beginPath(); c.moveTo(96, 126); c.lineTo(142, 148); c.lineTo(134, 160); c.fill();
  c.strokeStyle = 'rgba(220,220,240,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(6, 100); c.quadraticCurveTo(70, 112, 112, 176); c.stroke();
  c.restore();
}
const fondo = (c: CanvasRenderingContext2D, w: number, h: number, a: string, b: string) => {
  const g = c.createLinearGradient(0, 0, w * 0.3, h);
  g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h);
};
const cartel = () => lienzo(1024, 256, (c) => {
  fondo(c, 1024, 256, '#aab4cc', '#eef1f5');
  coche(c, 0, 4, 1, 1); coche(c, 1024, 40, 0.84, -1);
  emblema(c, 520, 6, 392);
  c.font = '600 27px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#25304f';
  c.fillText('Mecánica General  ·  Compra/Venta  ·  Neumáticos  ·  Pre-ITV', 522, 240, 660);
});
const SERVICIOS = [['DIAGNOSIS', 'DISTRIBUCIONES', 'ELECTRICIDAD', 'ENGANCHES', 'BATERÍAS', 'PRE-ITV', 'MECÁNICA AGRÍCOLA', 'VENTA MAQUINARIA AGRÍCOLA'],
  ['CAMBIO DE ACEITE', 'NEUMÁTICOS', 'EMBRAGUES', 'AMORTIGUADORES', 'CARGA A. A.', 'FRENOS', 'DIRECCIONES']];
const panel = () => lienzo(1024, 488, (c) => {
  fondo(c, 1024, 488, '#8f9bc9', '#c9d0e2');
  c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#23252b'; c.font = '900 50px Impact, "Arial Black", system-ui, sans-serif'; c.fillText('TALLER MECÁNICO', 512, 44, 470);
  c.textAlign = 'left';
  SERVICIOS.forEach((lista, k) => lista.forEach((t, i) => {
    const x = k ? 610 : 50, y = 104 + i * 49;
    c.fillStyle = '#262b3c'; c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill();
    c.strokeStyle = '#dfe3ee'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 9, i, i + 4.4); c.stroke();
    if (i < 6 || k) { c.fillStyle = 'rgba(238,241,247,.72)'; c.fillRect(x + 30, y - 17, k ? 330 : 400, 34); }
    c.fillStyle = '#23283a'; c.font = '700 29px system-ui, sans-serif'; c.fillText(t, x + 40, y + 1, k ? 310 : 500);
  }));
  coche(c, 1024, 390, 0.42, -1); emblema(c, 800, 432, 130);
});
/** Placas pequeñas, todas en un lienzo: horario, taller autorizado, actividades, asociado, alarma y vado. */
const PLACAS = 6;
const placas = () => lienzo(192 * PLACAS, 240, (c) => {
  const en = (i: number, f: () => void) => { c.save(); c.translate(i * 192, 0); f(); c.restore(); };
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  en(0, () => {
    c.fillStyle = '#e4e4e4'; c.fillRect(0, 0, 192, 240); c.strokeStyle = '#9b9ea2'; c.lineWidth = 6; c.strokeRect(3, 3, 186, 234);
    c.fillStyle = '#3b3f46'; c.font = '800 34px system-ui, sans-serif'; c.fillText('HORARIO', 96, 50);
    c.font = '600 19px system-ui, sans-serif'; ['Lunes a viernes', '9:00 a 14:00', '16:30 a 19:30'].forEach((t, i) => c.fillText(t, 96, 96 + i * 44, 170));
  });
  en(1, () => {
    c.fillStyle = '#24407c'; c.fillRect(0, 0, 192, 240); c.fillStyle = '#eef0f2'; c.fillRect(14, 14, 164, 212);
    c.fillStyle = '#24407c'; for (const x of [52, 93, 134]) c.fillRect(x, 14, 5, 98); c.fillRect(14, 110, 164, 6); c.fillRect(14, 172, 164, 6); c.fillRect(93, 112, 5, 62);
    c.fillStyle = '#5c86b8'; c.fillRect(28, 26, 10, 72); c.beginPath(); c.moveTo(84, 24); c.lineTo(62, 62); c.lineTo(76, 62); c.lineTo(64, 98); c.lineTo(88, 54); c.lineTo(74, 54); c.fill();
    c.fillStyle = '#2b4f8c'; for (const x of [112, 156]) { c.beginPath(); c.arc(x, 156, 11, 0, 7); c.fill(); } c.fillRect(112, 134, 44, 13);
    c.fillStyle = '#8b93a0'; c.fillRect(36, 190, 120, 20);
  });
  en(2, () => {
    c.fillStyle = '#17191b'; c.fillRect(0, 0, 192, 240); c.fillStyle = '#d9d6c4';
    c.fillRect(22, 16, 148, 7); c.fillRect(44, 29, 104, 6); c.fillRect(94, 44, 4, 180);
    for (let i = 0; i < 6; i++) { c.fillRect(108, 48 + i * 27, 22, 18); c.fillRect(136, 53 + i * 27, 42, 5); if (i < 3) { c.fillRect(18, 48 + i * 36, 20, 28); c.fillRect(44, 58 + i * 36, 40, 5); } }
  });
  en(3, () => {
    c.fillStyle = '#1f4fa3'; c.fillRect(0, 0, 192, 240); c.fillStyle = '#f4f5f6'; c.font = '800 25px Rockwell, Georgia, serif'; c.fillText('TALLER', 96, 28); c.fillText('ASOCIADO', 96, 52);
    c.strokeStyle = '#f4f5f6'; c.lineWidth = 7; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(96 + 62 * Math.cos((i + 0.5) * 0.785), 120 + 62 * Math.sin((i + 0.5) * 0.785)); c.stroke();
    c.font = '900 74px system-ui, sans-serif'; c.fillText('S', 76, 138); c.fillStyle = '#d8323c'; c.fillText('J', 116, 154);
    c.fillStyle = '#f4f5f6'; c.fillRect(8, 192, 176, 42); c.fillStyle = '#24407c'; c.font = '700 31px system-ui, sans-serif'; c.fillText('SideroJaén', 96, 223, 164);
  });
  en(4, () => { c.fillStyle = '#c1262f'; c.fillRect(0, 0, 192, 240); c.fillStyle = '#efe6e4'; c.fillRect(24, 40, 144, 22); c.fillRect(24, 90, 100, 14); c.fillRect(24, 122, 120, 14); c.fillStyle = '#2a2a2d'; c.fillRect(0, 176, 192, 64); });
  en(5, () => {
    c.fillStyle = '#d9c23c'; c.fillRect(0, 0, 192, 240); c.fillStyle = '#c32b33'; c.beginPath(); c.arc(96, 92, 78, 0, 7); c.fill(); c.fillStyle = '#2b4f9c'; c.beginPath(); c.arc(96, 92, 60, 0, 7); c.fill();
    c.strokeStyle = '#c32b33'; c.lineWidth = 16; c.beginPath(); c.moveTo(54, 50); c.lineTo(138, 134); c.stroke();
    c.fillStyle = '#26282c'; c.font = '700 22px system-ui, sans-serif'; c.fillText('AYUNTAMIENTO', 96, 202, 170); c.fillText('LAHIGUERA', 96, 226, 150);
  });
});
const atlas = unico(() => pulir(new THREE.MeshLambertMaterial({ map: placas() }), 'plastico'));
function pegadas(lista: [i: number, r: Rect][], z: number) {
  return mergeGeometries(lista.map(([i, r]) => {
    const g = placa(r, z), uv = g.getAttribute('uv');
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + 0.01 + uv.getX(k) * 0.98) / PLACAS);
    return g;
  }))!;
}

const porton = () => lienzo(512, 576, (c) => { // 2,78 x 3,14 m
  const k = 576 / 3.14, corte = 576 - 2.1 * k;
  chapa('#b24a50', 'rgba(70,10,15,.45)')(c, 0, 512, 0, corte, 17);
  chapa('#bf2430', 'rgba(80,5,12,.45)')(c, 0, 512, corte, 576, 17);
  c.fillStyle = '#8f1c26'; c.fillRect(0, corte - 6, 512, 11);
  c.strokeStyle = '#7a131c'; c.lineWidth = 5; c.strokeRect(150, corte + 12, 160, 576 - corte); // la puerta de paso
  c.fillStyle = '#6d1118'; c.fillRect(254, 0, 4, corte);
  c.fillStyle = '#d8d8d8'; c.fillRect(162, corte + 178, 9, 26);
  for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(225,190,185,.16)'; c.fillRect(azar(i) * 512, azar(i + 80) * corte, 5, 10 + azar(i + 160) * 34); }
});

/** Perfil escalonado de la nave, con sus rincones en curva. Las cotas, sobre la acera del portón. */
function perfil(L: number, B: number, p0: number, p1: number, alto: number) {
  const a = 3.88, b = 4.3, c = 4.72;
  return new THREE.Shape().moveTo(0, B).lineTo(p0, B).lineTo(p0, alto).lineTo(p1, alto).lineTo(p1, B).lineTo(L, B).lineTo(L, a)
    .lineTo(8.86, a).quadraticCurveTo(8.54, a, 8.5, b).lineTo(7.32, b).quadraticCurveTo(7, b, 6.96, c)
    .lineTo(4.6, c).quadraticCurveTo(4.56, b, 4.24, b).lineTo(2.2, b).quadraticCurveTo(2.16, a, 1.84, a).lineTo(0, a).closePath();
}
const agujero = ([x0, x1, y0, y1]: Rect) => new THREE.Path().moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1).lineTo(x0, y1).closePath();

const nave: Fachada = {
  at: [402.38, -179.12], tono: '#e9e8e3', obstaculo: tira(T0, T1), despejado: 19,
  top: (height) => height(402, -179.5) + 3.15, // el tejado queda detrás del remate, sin asomar
  farolas: [[417.05, -186.42, -0.351, -0.937], [402.5, -189.1, 0.37, 0.93]], // la segunda, por la foto aérea: sitio aproximado
  build(w) {
    const { L, B, group, put, suelo } = marco(w, 7.5);
    const mate = merge(), brillo = merge(), rojo = merge();
    const p0 = 5.86, p1 = 9.16, alto = 3.2, ventana: Rect = [3.1, 4.35, 1.35, 2.5];
    const s = perfil(L, B, p0, p1, alto);
    s.holes.push(agujero(ventana));
    mate.add(new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false, curveSegments: 6 }), BLANCO, [0, 0, -0.25]);
    for (const [x0, x1] of [[0, p0], [p1, L]]) mate.box(GRIS, [x1 - x0, 1.07 - B, 0.024], [(x0 + x1) / 2, (1.07 + B) / 2, 0.012]);

    // Portón de chapa roja, metido en su marco.
    for (const [x0, x1] of [[p0, p0 + 0.27], [p1 - 0.25, p1]]) rojo.box(ROJO, [x1 - x0, alto - B, 0.24], [(x0 + x1) / 2, (alto + B) / 2, -0.09]);
    rojo.box(ROJO, [p1 - p0, 0.09, 0.24], [(p0 + p1) / 2, alto - 0.045, -0.09]);
    put(placa([p0 + 0.27, p1 - 0.25, -0.04, 3.12], -0.13), pulir(new THREE.MeshLambertMaterial({ map: porton() }), 'metal'), false);
    mate.box('#6f6a64', [p1 - p0, 0.1, 0.3], [(p0 + p1) / 2, -0.07, -0.1]);

    // Ventana con reja y alféizar de barro.
    hueco(mate, brillo, ventana, '#d9d8d3', BLANCO, 0);
    reja(brillo, ventana, 0.03);
    for (const y of [ventana[2], 1.93, ventana[3]]) brillo.box('#4b535b', [1.27, 0.05, 0.05], [3.725, y, 0.02]);
    for (const x of [ventana[0], ventana[1]]) brillo.box('#4b535b', [0.05, 1.17, 0.05], [x, 1.925, 0.02]);
    mate.box('#94583c', [1.33, 0.05, 0.12], [3.725, 1.3, 0.04]);

    // Los dos carteles y las placas.
    const lona: Rect = [0.45, 3.85, 2.82, 3.6], tablero: Rect = [0.45, 2.72, 1.68, 2.72];
    for (const r of [lona, tablero]) mate.box('#9aa2ae', [r[1] - r[0] + 0.02, r[3] - r[2] + 0.02, 0.02], [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, 0.01]);
    put(placa(lona, 0.024), pulir(new THREE.MeshLambertMaterial({ map: cartel() }), 'plastico'), false);
    put(placa(tablero, 0.024), pulir(new THREE.MeshLambertMaterial({ map: panel() }), 'plastico'), false);
    put(pegadas([[0, [5.32, 5.64, 1.3, 1.62]], [1, [9.25, 9.63, 2.48, 2.92]], [2, [9.72, 10.1, 2.46, 2.9]], [3, [9.62, 9.92, 1.45, 1.87]], [4, [5.42, 5.68, 2.3, 2.62]]], 0.015), atlas(), false);

    // Contador, alarma, registro, bajante y cables.
    mate.box('#e3e3df', [0.3, 0.4, 0.16], [4.66, 1.46, 0.08]);
    mate.box('#e3e3df', [0.24, 0.34, 0.12], [4.66, 1.1, 0.06]);
    mate.box('#4d4a35', [0.15, 0.2, 0.01], [4.66, 1.5, 0.165]);
    mate.box('#c2343a', [0.26, 0.3, 0.1], [5.5, 2.84, 0.05]);
    mate.box('#d6d5d0', [0.18, 0.26, 0.12], [4.72, 2.86, 0.06]);
    mate.box('#777d84', [0.32, 0.2, 0.02], [9.92, 0.6, 0.03]);
    brillo.rod('#8e979c', [L - 0.12, suelo(L - 0.12, 0.05), 0.05], [L - 0.12, 2.75, 0.05], 0.025);
    for (const [y, z] of [[3.72, 0.05], [3.75, 0.08], [3.69, 0.07]])
      for (let i = 0; i < 6; i++) {
        const x = (k: number) => 0.02 + (k * (L - 0.1)) / 6, h = (k: number) => (k === 6 ? y - 0.25 : y - (k % 2 ? 0.03 : 0));
        mate.rod(NEGRO, [x(i), h(i), z], [x(i + 1), h(i + 1), z], 0.018, 4);
      }
    // Postes de la esquina y el cable que cruza por delante de la casa.
    for (const [x, h] of [[-0.05, 5.6], [-0.24, 5.3]]) brillo.rod('#6d757a', [x, suelo(x, 0.1) - 0.2, 0.1], [x, h, 0.1], 0.032, 6);
    const pende = (a: V, b: V, f: number) => {
      const q = (k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 4 * f * k * (1 - k), a[2] + (b[2] - a[2]) * k];
      for (let i = 0; i < 7; i++) mate.rod(NEGRO, q(i / 7), q((i + 1) / 7), 0.02, 4);
    };
    pende([-0.05, 5.2, 0.1], [-12, 5.5, 0.1], 0.3);
    pende([-0.05, 5.3, 0.1], [0.2, 3.74, 0.08], 0.05);

    // Acera de baldosa con su bordillo, desde la verja hasta el final de la tapia. Se ensancha hacia abajo, como la calle.
    const a0 = -11.5, a1 = L + 13, ancho = (x: number) => 1.5 + (x - 5) * 0.026;
    const acera = new THREE.PlaneGeometry(a1 - a0, 1, 48, 4).rotateX(-Math.PI / 2).translate((a0 + a1) / 2, 0, 0.5), pos = acera.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i) * (ancho(x) + 0.12) - 0.12;
      pos.setXYZ(i, x, suelo(x, z) + 0.05, z);
    }
    acera.computeVertexNormals();
    put(enMetros(acera), material(lienzo(128, 128, (k) => {
      k.fillStyle = '#857b6f'; k.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 9; i++) { k.fillStyle = ['#a99c8c', '#b1a494', '#a19484'][Math.floor(azar(i + 40) * 3)]; k.fillRect((i % 3) * 42.7 + 1, Math.floor(i / 3) * 42.7 + 1, 40.7, 40.7); }
    })), false);
    for (let i = 0, n = 24, d = (a1 - a0) / n; i < n; i++) {
      const x = a0 + d * i, z = ancho(x), y = suelo(x, z), q = suelo(x + d, ancho(x + d));
      mate.box('#a8a198', [Math.hypot(d, q - y) + 0.01, 0.2, 0.14], [x + d / 2, (y + q) / 2 - 0.045, z + 0.06], [0, -Math.atan2(ancho(x + d) - z, d), Math.atan2(q - y, d)]);
    }

    put(rojo.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'metal'));
    cerrar(put, mate, brillo);
    const todo = new THREE.Group();
    todo.add(group, tapia(w));
    return todo;
  },
};

/** Tapia blanca del solar de al lado, con su portón gris. El lado del fondo es supuesto: solo se sabe el linde. */
function tapia(w: Parameters<Fachada['build']>[0]) {
  const { L, B, group, put, suelo, loc } = marco({ ...w, a: T0, c: T1, bot: w.bot - 0.6 }, 5);
  const mate = merge(), brillo = merge(), g0 = 3.4, g1 = 7, alto = (x: number) => suelo(x, 0) + 2.5, tope = alto(g0) + 0.06;
  const s = new THREE.Shape().moveTo(0, B).lineTo(g0, B).lineTo(g0, alto(g0)).lineTo(0, alto(0)).closePath();
  const r = new THREE.Shape().moveTo(g1, B).lineTo(L, B).lineTo(L, alto(L)).lineTo(g1, alto(g1)).closePath();
  for (const q of [s, r]) mate.add(new THREE.ExtrudeGeometry(q, { depth: 0.2, bevelEnabled: false }), BLANCO, [0, 0, -0.2]);
  const fin = loc(...T2), largo = Math.hypot(fin.x - L, fin.z);
  mate.box(BLANCO, [largo, alto(L) - B, 0.18], [(fin.x + L) / 2, (alto(L) + B) / 2, fin.z / 2], [0, Math.atan2(-fin.z, fin.x - L), 0]);
  for (const x of [g0 + 0.05, g1 - 0.05, 9.7]) brillo.box('#2c3032', [0.12, (x > 9 ? alto(x) : tope) - B, 0.1], [x, ((x > 9 ? alto(x) : tope) + B) / 2, -0.03]);
  brillo.box('#2c3032', [g1 - g0, 0.09, 0.1], [(g0 + g1) / 2, tope - 0.03, -0.03]);
  put(placa([g0 + 0.1, g1 - 0.1, suelo(g1, 0) + 0.02, tope - 0.06], -0.05), pulir(new THREE.MeshLambertMaterial({ map: lienzo(512, 256, (c) => {
    chapa('#666a69', 'rgba(20,22,24,.5)')(c, 0, 512, 0, 256, 15); c.fillStyle = '#33373a'; c.fillRect(254, 0, 5, 256);
  }) }), 'metal'), false);
  put(pegadas([[5, [g0 + 0.28, g0 + 0.6, 1.85, 2.27]]], -0.03), atlas(), false);
  mate.box('#c9c9c4', [0.72, 0.72, 0.03], [0.85, 1.55, 0.015]);
  mate.box('#8f8e8a', [0.34, 0.24, 0.02], [0.6, 0.55, 0.01]);
  cerrar(put, mate, brillo);
  return group;
}

/** Los costados de la nave: enlucido hacia la casa y ladrillo visto hacia el solar. */
export const costado = (at: P, visto: boolean, color = '#e4e2dc', obra = ladrillo): Fachada => ({
  at,
  build(w) {
    const { L, B, T, group, put } = marco(w, 1), m = merge();
    pared(m, visto ? '#ffffff' : color, L, B, T, []);
    visto ? put(enMetros(m.done()), obra()) : cerrar(put, m, null);
    return group;
  },
});

// ---------- la casa de los arcos
const FONDO = 1.6, SUELO = 0.08, BAJO = 0.95, PISO = 3.2; // porche, solería, zócalo de laja y suelo del balcón
/** Hueco de arriba: recto con las esquinas redondeadas. */
const redondo = (x0: number, x1: number, y0: number, y1: number, r: number) => new THREE.Path().moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1 - r)
  .absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false).lineTo(x0 + r, y1).absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false).lineTo(x0, y0);
/** Techos blancos que miran al suelo: con la luz del suelo salían marrones. De noche, apagados. */
const techos = unico(() => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7d8088' }));
const claro = (k: number) => { techos().emissiveIntensity = 0.75 * (1 - k); };
/** Alero blanco con su canalón, a lo largo de una pared. */
function alero(m: Piezas, x0: number, x1: number, T: number, v: number) {
  m.box('#e6e4de', [x1 - x0, 0.14, v], [(x0 + x1) / 2, T - 0.02, v / 2]);
  m.box('#c9ccce', [x1 - x0, 0.12, 0.1], [(x0 + x1) / 2, T + 0.04, v + 0.04]);
  m.quad('#9a6a50', x1 - x0, v + 0.1, [(x0 + x1) / 2, T + 0.1, v / 2], [-Math.PI / 2 + 0.05, 0, 0]);
}

const casa: Fachada = {
  at: [391, -173.15], tono: BLANCO, obstaculo: tira(V0, V1), libre: 10, night: claro,
  build(w) {
    const { L, B, T, group, put } = marco(w, 6);
    const mate = merge(), brillo = merge(), piedra = merge(), arriba = T - 0.42, techo = 2.85;
    const bocas: P[] = [[0.45, 3.93], [4.43, 7.93]];
    const s = new THREE.Shape().moveTo(0, B);
    for (const [x0, x1] of bocas) s.lineTo(x0, B).lineTo(x0, 1.5).absellipse((x0 + x1) / 2, 1.5, (x1 - x0) / 2, 1.02, Math.PI, 0, true).lineTo(x1, B);
    s.lineTo(L, B).lineTo(L, T).lineTo(0, T).closePath();
    for (const [x0, x1] of bocas) s.holes.push(redondo(x0, x1, PISO, arriba, 0.5));
    mate.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }), BLANCO, [0, 0, -0.3]);
    for (const [x0, x1] of [[0, 0.45], [3.93, 4.43], [7.93, L]]) piedra.box('#ffffff', [x1 - x0 + 0.03, BAJO - B, 0.36], [(x0 + x1) / 2, (BAJO + B) / 2, -0.14]);

    // Fondo del porche y del balcón, con sus techos y suelos.
    const M = L / 2, W1: Rect = [0.3, 1, 0.98, 2.15], W2: Rect = [1.5, 2.5, 0.98, 2.15], D: Rect = [3.65, 4.6, SUELO, 2.2];
    const A1: Rect = [1.2, 2.15, PISO, 5.25], A2: Rect = [5.2, 6.15, PISO, 5.25];
    const atras = merge();
    pared(atras, '#e9e7e1', L, B, T, [W1, W2, D, A1, A2]);
    put(atras.done().translate(0, 0, -FONDO), new THREE.MeshLambertMaterial({ vertexColors: true }));
    for (const [x0, x1] of [[0, D[0]], [D[1], L]]) piedra.box('#ffffff', [x1 - x0, BAJO - B, 0.05], [(x0 + x1) / 2, (BAJO + B) / 2, 0.025 - FONDO]);
    mate.quad('#e2e0d9', FONDO, T - B, [0.004, (T + B) / 2, -FONDO / 2], [0, Math.PI / 2, 0]);
    const cielo = merge();
    for (const y of [techo, T - 0.08]) cielo.quad(BLANCO, L - 0.04, FONDO - 0.04, [M, y, -FONDO / 2], [Math.PI / 2, 0, 0]);
    cielo.quad(BLANCO, L + 0.7, 0.7, [(L + 0.7) / 2, T - 0.095, 0.35], [Math.PI / 2, 0, 0]);
    put(cielo.done(), techos(), false);
    mate.quad('#a98f74', L - 0.04, FONDO - 0.04, [M, PISO - 0.01, -FONDO / 2], [-Math.PI / 2, 0, 0]);
    for (const r of [W1, W2, A1, A2]) hueco(mate, brillo, r, '#cbb185', MADERA, 1, -FONDO);
    hueco(mate, brillo, D, '#8a6b4c', '#3d2b22', 1, -FONDO);
    for (const [x0, x1, y0, y1] of [W1, W2]) { // rejas con su copete
      const n = Math.round((x1 - x0 + 0.16) / 0.13), z = -FONDO + 0.12, m = (x0 + x1) / 2;
      for (let i = 0; i <= n; i++) brillo.box(VERJA, [0.016, y1 - y0 + 0.14, 0.016], [x0 - 0.08 + ((x1 - x0 + 0.16) * i) / n, (y0 + y1) / 2, z]);
      for (const y of [y0 - 0.07, y0 + 0.2, y1 - 0.15, y1 + 0.07]) brillo.box(VERJA, [x1 - x0 + 0.18, 0.024, 0.02], [m, y, z]);
      for (const q of [-1, 1]) brillo.box(VERJA, [(x1 - x0) / 2 + 0.08, 0.02, 0.02], [m + q * (x1 - x0) / 4, y1 + 0.15, z], [0, 0, -q * 0.24]);
      brillo.box(VERJA, [0.1, 0.1, 0.015], [m, y1 + 0.24, z], [0, 0, Math.PI / 4]);
    }
    for (const [x, y] of [[3.1, 1.95], [3, 5.05], [7, 5.05]]) { // faroles de pared
      brillo.box('#6c6f68', [0.16, 0.24, 0.16], [x, y, -FONDO + 0.2]);
      brillo.box('#4d504b', [0.2, 0.05, 0.2], [x, y + 0.15, -FONDO + 0.2]);
      brillo.box('#4d504b', [0.03, 0.03, 0.2], [x, y - 0.16, -FONDO + 0.1]);
    }
    mate.box('#c8b98f', [0.24, 0.32, 0.12], [5.15, 1.4, 0.06 - FONDO]); // buzón
    for (const [x0, x1] of bocas) balcon(brillo, [x0, PISO, -0.12], [x1, PISO, -0.12]);
    alero(mate, 0, L + 0.7, T, 0.7);

    put(enMetros(piedra.done()), laja());
    cerrar(put, mate, brillo);
    const todo = new THREE.Group();
    todo.add(group, verja(w));
    return todo;
  },
};

/** Barandilla de balaustres con un adorno cada poco. */
export function balcon(m: Piezas, a: V, b: V) {
  baranda(m, a, b, 0.92);
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.15)), giro = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) for (const [y, k] of [[0.32, 0.11], [0.47, 0.15], [0.63, 0.1]]) {
    const q = (i + 0.5) / n;
    m.box(VERJA, [k, k, 0.018], [a[0] + (b[0] - a[0]) * q, a[1] + y, a[2] + (b[2] - a[2]) * q], [0, giro, Math.PI / 4]);
  }
}

const lado: Fachada = {
  at: [395.7, -170.62],
  build(w) {
    const { L, B, T, group, put } = marco(w, 1);
    const mate = merge(), brillo = merge(), piedra = merge(), x0 = 0.32, x1 = FONDO - 0.12;
    const s = new THREE.Shape().moveTo(0, B).lineTo(x0, B).lineTo(x0, 1.75).absarc((x0 + x1) / 2, 1.75, (x1 - x0) / 2, Math.PI, 0, true).lineTo(x1, B).lineTo(L, B).lineTo(L, T).lineTo(0, T).closePath();
    s.holes.push(redondo(x0, x1, PISO, T - 0.42, 0.4));
    mate.add(new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false, curveSegments: 12 }), BLANCO, [0, 0, -0.25]);
    for (const [a, b] of [[0, x0], [x1, L]]) piedra.box('#ffffff', [b - a, BAJO - B, 0.05], [(a + b) / 2, (BAJO + B) / 2, 0.02]);
    balcon(brillo, [x0, PISO, -0.12], [x1, PISO, -0.12]);
    const v: Rect = [3.4, 4.3, 1.1, 2.2];
    mate.box(MADERA, [v[1] - v[0], v[3] - v[2], 0.02], [(v[0] + v[1]) / 2, (v[2] + v[3]) / 2, 0.01]);
    reja(brillo, v, 0.08);
    alero(mate, -0.7, L, T, 0.7);
    const cielo = merge();
    cielo.quad(BLANCO, L, 0.7, [L / 2, T - 0.096, 0.35], [Math.PI / 2, 0, 0]);
    put(cielo.done(), techos(), false);
    put(enMetros(piedra.done()), laja());
    cerrar(put, mate, brillo);
    return group;
  },
};

/** Ala del fondo: garaje abajo y ventana arriba. */
const ala: Fachada = {
  at: [397.65, -167.65],
  build(w) {
    const { L, B, T, group, put } = marco(w, 1.4);
    const mate = merge(), brillo = merge(), garaje: Rect = [0.2, L - 0.2, B, 2.5], v: Rect = [0.95, 1.85, 3.9, 5.2];
    pared(mate, BLANCO, L, B, T, [garaje, v]);
    hueco(mate, brillo, v, '#cbb185', MADERA, 1);
    hueco(mate, brillo, garaje, '#d9d7d0', '#a87138', 1);
    for (let x = 0.42; x < L - 0.3; x += 0.2) mate.box('#7d5226', [0.02, 2.4, 0.01], [x, 1.25, -0.09]);
    baranda(brillo, [v[0], v[2], 0.03], [v[1], v[2], 0.03], 0.45);
    alero(mate, 0, L, T, 0.35);
    cerrar(put, mate, brillo);
    return group;
  },
};

/** Verja de la calle, con sus pilares de ladrillo, la cancela, el portón de dos hojas y el patio. */
function verja(w: Parameters<Fachada['build']>[0]) {
  const { L, group, put, suelo } = marco({ ...w, a: V0, c: V1 }, 5.8);
  const mate = merge(), brillo = merge(), rojo = merge(), grava = merge(), y = (x: number) => suelo(x, 0), Z = -0.18;
  const caja = (m: Piezas, color: string, x0: number, x1: number, y0: number, y1: number, d: number) => m.box(color, [x1 - x0, y1 - y0, d], [(x0 + x1) / 2, (y0 + y1) / 2, Z]);
  const pilares = [0.2, 3.95, 8, L - 0.2];
  for (const x of pilares) { caja(rojo, '#ffffff', x - 0.19, x + 0.19, y(x) - 0.4, y(x) + 1.58, 0.38); caja(mate, '#a24a35', x - 0.22, x + 0.22, y(x) + 1.58, y(x) + 1.64, 0.44); }
  /** Barrotes con punta de lanza entre dos puntos, de `y0` a la altura que diga `h`. */
  const lanzas = (x0: number, x1: number, y0: number, h: (k: number) => number, travesanos: number[]) => {
    const n = Math.round((x1 - x0) / 0.135);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, t = h(i / n);
      brillo.box(VERJA, [0.018, t - y0, 0.018], [x, (t + y0) / 2, Z]);
      brillo.box(VERJA, [0.034, 0.05, 0.034], [x, y0 + (t - y0) * 0.45, Z]);
      brillo.add(new THREE.ConeGeometry(0.026, 0.12, 4), VERJA, [x, t + 0.05, Z]);
      if (i % 8 === 4) for (const [q, k] of [[0.36, 0.12], [0.5, 0.17], [0.64, 0.11]]) brillo.box(VERJA, [k, k, 0.018], [x, y0 + (t - y0) * q, Z], [0, 0, Math.PI / 4]);
    }
    for (const q of travesanos) brillo.box(VERJA, [x1 - x0, 0.035, 0.035], [(x0 + x1) / 2, q, Z]);
  };
  for (const [x0, x1] of [[0.39, 3.76], [4.14, 5.3], [6.36, 7.81]]) {
    const q = y((x0 + x1) / 2);
    caja(grava, '#ffffff', x0, x1, q - 0.4, q + 0.32, 0.26);
    caja(rojo, '#ffffff', x0, x1, q + 0.32, q + 0.44, 0.32);
    lanzas(x0 + 0.06, x1 - 0.06, q + 0.5, () => q + 1.42, [q + 0.52, q + 1.34]);
  }
  for (const x of [5.35, 6.31]) { caja(brillo, VERJA, x - 0.05, x + 0.05, y(x) - 0.2, y(x) + 1.95, 0.1); brillo.add(new THREE.ConeGeometry(0.06, 0.2, 6), VERJA, [x, y(x) + 2.05, Z]); }
  const c = y(5.83), g = y(9.6);
  caja(brillo, VERJA, 5.42, 6.24, c + 0.1, c + 0.5, 0.03);
  lanzas(5.42, 6.24, c + 0.5, (k) => c + 1.42 + 0.35 * Math.sin(k * Math.PI), [c + 1.34]);
  caja(brillo, VERJA, 8.24, L - 0.44, g + 0.08, g + 0.5, 0.03);
  lanzas(8.24, L - 0.44, g + 0.5, (k) => g + 1.4 + 0.42 * (1 - Math.abs(2 * k - 1)) ** 1.5, [g + 1.32]);
  // Contador en el primer pilar.
  mate.box('#e4e4e0', [0.32, 0.78, 0.14], [0.24, y(0.2) + 1.12, 0.07]);
  mate.box('#8a8a78', [0.16, 0.24, 0.01], [0.24, y(0.2) + 1.3, 0.145]);

  // Solería de china lavada: entra bajo el porche y llega hasta el garaje.
  const patio = new THREE.PlaneGeometry(L, 10.6, 24, 22).rotateX(-Math.PI / 2).translate(L / 2, 0, -5.4), pos = patio.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setY(i, suelo(pos.getX(i), pos.getZ(i)) + 0.07);
  patio.computeVertexNormals();
  put(enMetros(patio), china(), false);
  put(enMetros(rojo.done()), ladrilloVivo());
  put(enMetros(grava.done()), china());
  cerrar(put, mate, brillo);
  return group;
}

export const TALLER: Fachada[] = [nave, costado([398.88, -169.03], false), costado([409.05, -171.78], true), casa, lado, ala];
