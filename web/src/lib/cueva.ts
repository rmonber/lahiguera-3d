/** Bar La Cueva, Ramón y Cajal, 8, en los bajos de la casa alta de la esquina de la plaza, con las capturas que pasó el
 *  mantenedor (octubre de 2026). El costado de la casa y el toldo son de El Olivo: están en olivo.ts.
 *  La otra entrada, bajando unas escaleras desde la plaza, falta: no hay fotos.
 *  El rótulo es un dibujo aproximado; que luzca de noche es supuesto. Medidas a ojo, en coordenadas de la pared (ver fachada.ts). */
import * as THREE from 'three';
import { aparejo, azar, cerrar, enMetros, HIERRO, hueco, lienzo, marco, material, pared, placa, unico, type Piezas, type Rect } from './fachada';
import { merge, type V } from './geo';
import type { Fachada } from './locales';
import { aparato, barrote, recortes, type Recortes, type Trozo } from './panaderia';

const CAL = '#f8f7f4', CREMA = '#f3d9a6', ROJO = '#c9666a', TEJA = '#c0785a';
const ROTULO: Trozo = [0, 0, 512, 560], BALLESTA: Trozo = [512, 0, 512, 768], MALLA: Trozo = [0, 560, 384, 208], PROHIBIDO: Trozo = [0, 768, 256, 256],
  CARGA: Trozo = [256, 768, 256, 192], REJILLA: Trozo = [512, 768, 192, 256], VENTILA: Trozo = [704, 768, 192, 256], PLACA: Trozo = [896, 768, 96, 128];

const dibujo = unico(() => lienzo(1024, 1024, (c) => {
  const en = ([x, y, w, h]: Trozo, f: (w: number, h: number) => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(w, h); c.restore(); };
  const texto = (t: string, x: number, y: number, fuente: string, color: string, ancho?: number) => { c.font = fuente; c.fillStyle = color; c.fillText(t, x, y, ancho); };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  en(ROTULO, () => {
    const rojo = '#c23b47', crema = '#f6e6d2';
    c.fillStyle = rojo; c.beginPath(); c.moveTo(66, 330); c.lineTo(66, 200); c.arc(256, 200, 190, Math.PI, 0); c.lineTo(446, 330); c.fill();
    c.beginPath(); c.roundRect(42, 400, 428, 154, 26); c.fill();
    c.fillStyle = '#4a3b36'; c.beginPath(); c.moveTo(130, 330); c.lineTo(130, 200); c.arc(256, 200, 126, Math.PI, 0); c.lineTo(382, 330); c.fill();
    // El cervecero, solo la silueta: sombrero, cabeza, barriga y el brazo con la jarra.
    c.fillStyle = '#e9dccb';
    for (const [x, y, a, b] of [[250, 268, 66, 62], [246, 190, 46, 44], [242, 134, 27, 27], [190, 236, 22, 52]]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); }
    c.fillRect(206, 104, 74, 13); c.fillRect(222, 86, 42, 22);
    c.lineWidth = 27; c.strokeStyle = '#e9dccb'; c.lineCap = 'round'; c.beginPath(); c.moveTo(284, 190); c.lineTo(334, 190); c.lineTo(338, 146); c.stroke();
    c.fillRect(318, 100, 42, 46); c.strokeStyle = '#8c7a6d'; c.lineWidth = 6; c.beginPath(); c.moveTo(190, 262); c.lineTo(312, 262); c.stroke();
    for (let i = 0; i < 26; i++) { const a = Math.PI + 0.12 + (i * (Math.PI - 0.24)) / 25; c.save(); c.translate(256 + Math.cos(a) * 158, 200 + Math.sin(a) * 158); c.rotate(a + Math.PI / 2); c.fillStyle = '#eab9b2'; c.fillRect(-5, -9, 10, 18); c.restore(); }
    c.fillStyle = rojo; c.beginPath(); c.roundRect(2, 292, 508, 136, 66); c.fill();
    c.fillStyle = crema; c.beginPath(); c.roundRect(18, 306, 476, 108, 54); c.fill();
    texto('Cruzcampo', 256, 364, '700 84px Georgia, serif', rojo, 420);
    texto('LA CUEVA', 256, 488, '800 74px system-ui, sans-serif', '#fff8ee', 370);
  });
  en(BALLESTA, (w, h) => {
    c.fillStyle = '#17150f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.fillStyle = ['#3a3122', '#57472c', '#231f18'][i % 3]; c.fillRect(azar(i) * w, 90 + azar(i + 20) * 500, 40, 60 + azar(i + 9) * 110); }
    c.strokeStyle = '#a9aba6'; c.lineWidth = 7;
    for (const y of [120, 330, 540, 700]) for (let i = 0; i < 9; i++) { const x = 16 + i * 53.4; for (const s of [1, -1]) { c.beginPath(); c.moveTo(x, y - s * 56); c.lineTo(x + 53.4, y + s * 56); c.stroke(); } }
    c.fillStyle = '#c4c6c1'; for (let i = 0; i <= 9; i++) c.fillRect(9 + i * 53.4, 0, i === 4 ? 22 : 13, h);
    c.fillStyle = '#5d5b54'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 10, w, 10);
  });
  en(MALLA, (w, h) => { c.fillStyle = '#4b4a43'; c.fillRect(0, 0, w, h); c.fillStyle = '#79776d'; for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 3, h); for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 2); });
  en(PROHIBIDO, () => {
    for (const [r, k] of [[127, '#e23b2e'], [92, '#2c56a8']] as const) { c.fillStyle = k; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }
    c.translate(128, 128); c.rotate(Math.PI / 4); c.fillStyle = '#e23b2e'; c.fillRect(-98, -15, 196, 30);
  });
  en(CARGA, (w, h) => {
    c.fillStyle = '#23262a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f4f0'; c.fillRect(7, 7, w - 14, h - 14);
    ['EXCEPTO CARGA Y DESCARGA', 'De lunes a viernes', 'De 8.00 a 14.00 y', 'de 16.00 a 18.00 horas', 'Sábados', 'De 8.00 a 14.00 horas'].forEach((t, i) => texto(t, w / 2, 28 + i * 27, `700 ${i ? 20 : 17}px system-ui, sans-serif`, '#22252a', w - 24));
  });
  en(REJILLA, (w, h) => {
    c.fillStyle = '#7b776c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5b574d'; c.lineWidth = 2.5;
    for (let k = -h; k < w; k += 9) for (const s of [0, 1]) { c.beginPath(); c.moveTo(k, s ? h : 0); c.lineTo(k + h, s ? 0 : h); c.stroke(); }
    c.fillStyle = 'rgba(40,38,34,.35)'; c.beginPath(); c.arc(w / 2, h / 2, 82, 0, 7); c.fill(); c.strokeStyle = '#e7e6e0'; c.lineWidth = 12; c.strokeRect(0, 0, w, h);
  });
  en(VENTILA, (w, h) => { c.fillStyle = '#edece7'; c.fillRect(0, 0, w, h); c.fillStyle = '#55554f'; for (let y = 8; y < h - 14; y += 21) for (let x = 14; x < w - 24; x += 34) c.fillRect(x, y, 25, 15); });
  en(PLACA, () => { c.fillStyle = '#f3f3f1'; c.fillRect(0, 0, 96, 128); c.fillStyle = '#4b5273'; c.fillRect(0, 58, 96, 50); c.fillStyle = '#a3438a'; c.fillRect(0, 108, 96, 20); c.fillStyle = '#c9cbd6'; c.fillRect(30, 72, 36, 8); c.fillStyle = '#8b8d9c'; c.fillRect(34, 16, 28, 24); });
}));
const chapas = unico(() => new THREE.MeshLambertMaterial({ map: dibujo(), alphaTest: 0.45 }));
const letrero = unico(() => new THREE.MeshLambertMaterial({ map: dibujo(), alphaTest: 0.45, emissive: '#ffffff', emissiveMap: dibujo(), emissiveIntensity: 0 }));
export const ladrillo = unico(() => material(aparejo([192, 112, 82], '#b59a86', 15)));

/** La franja sin pintar entre el bar y el balcón, con sus chorreones y sus dos ventanucos. */
const manchas = () => lienzo(512, 256, (c) => {
  c.fillStyle = '#efece5'; c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 130; i++) {
    const x = i < 60 ? 400 + azar(i) * 112 : azar(i) * 512, h = 25 + azar(i + 200) * 120;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(105,100,90,${i < 60 ? 0.17 : 0.1})`); g.addColorStop(1, 'rgba(105,100,90,0)');
    c.save(); c.translate(x, azar(i + 400) * 170); c.fillStyle = g; c.fillRect(0, 0, 6 + azar(i + 300) * 24, h); c.restore();
  }
  for (const x of [178, 294]) { c.fillStyle = '#d2b083'; c.fillRect(x, 74, 40, 38); c.fillStyle = '#4b3527'; c.fillRect(x + 7, 80, 33, 29); }
});

/** Máquina grande de aire, de dos ventiladores, sobre sus palomillas oxidadas. */
function maquina(m: Piezas, b: Piezas, r: Recortes, x: number, y: number) {
  const w = 0.93, h = 1.2, z0 = 0.14, d = 0.36, f = z0 + d;
  m.box('#e8e6df', [w, h, d], [x, y + h / 2, z0 + d / 2]);
  for (const k of [0.27, 0.73]) r.add(REJILLA, 0.5, 0.54, [x - 0.2, y + h * k, f + 0.004]);
  r.add(VENTILA, d - 0.05, h - 0.08, [x - w / 2 - 0.004, y + h / 2, z0 + d / 2], [0, -Math.PI / 2, 0]);
  b.box('#4a4b4a', [0.07, 0.03, 0.01], [x + 0.13, y + h * 0.52, f + 0.005]);
  m.box('#cfc9b6', [w, 0.05, 0.06], [x, y - 0.03, f - 0.06]);
  for (const q of [x - 0.32, x + 0.32]) {
    m.box('#cfc9b6', [0.05, 0.05, f], [q, y - 0.05, f / 2]);
    b.rod('#7d4a35', [q, y - 0.42, 0.01], [q, y - 0.06, f - 0.04], 0.017, 4);
  }
}
/** Balcón de obra con canto de barro y baranda torneada, con tres piezas de volutas. */
function balcon(m: Piezas, b: Piezas, x0: number, x1: number, y: number, f = 0.75) {
  const x = (x0 + x1) / 2, w = x1 - x0, n = Math.round(w / 0.17), alto = 0.98;
  m.box('#e9e7e1', [w, 0.27, f], [x, y - 0.165, f / 2]);
  m.box('#a9583e', [w + 0.04, 0.045, f + 0.03], [x, y - 0.02, f / 2]);
  const z = f - 0.06, p0 = x0 + 0.05, p1 = x1 - 0.05;
  for (let i = 0; i <= n; i++) if (![0.2, 0.5, 0.8].some((k) => Math.round(k * n) === i)) barrote(b, p0 + ((p1 - p0) * i) / n, y, y + alto, z, HIERRO);
  for (const k of [0.2, 0.5, 0.8]) {
    const q = p0 + ((p1 - p0) * Math.round(k * n)) / n;
    b.box(HIERRO, [0.014, alto, 0.014], [q, y + alto / 2, z]);
    for (const [s, h] of [[-1, 0.36], [1, 0.36], [-1, 0.5], [1, 0.5], [-1, 0.64], [1, 0.64]]) b.add(new THREE.TorusGeometry(0.042, 0.009, 4, 9), HIERRO, [q + s * 0.043, y + h * alto, z]);
  }
  for (const q of [p0, p1]) for (const k of [0.1, 0.3, 0.5]) barrote(b, q, y, y + alto, k, HIERRO);
  for (const h of [0.05, alto]) {
    b.box(HIERRO, [p1 - p0, 0.028, 0.035], [x, y + h, z]);
    for (const q of [p0, p1]) b.box(HIERRO, [0.035, 0.028, z], [q, y + h, z / 2]);
  }
}
/** Fila de tejas del alero: de la pared hacia fuera. */
export function tejas(m: Piezas, x0: number, x1: number, y: number, vuela: number) {
  m.box(TEJA, [x1 - x0, 0.09, vuela * 0.6], [(x0 + x1) / 2, y - 0.1, vuela * 0.3]);
  const n = Math.max(1, Math.round((x1 - x0) / 0.22));
  for (let i = 0; i <= n; i++) m.rod(['#8d6a55', '#a5745a', '#97705c'][i % 3], [x0 + ((x1 - x0) * i) / n, y + 0.03, -0.1], [x0 + ((x1 - x0) * i) / n, y - 0.04, vuela], 0.075, 6);
}

/** Farol de pared, con su brazo de volutas. */
export function farolPared(brillo: Piezas, put: ReturnType<typeof marco>['put'], fx: number, fy: number, fz: number) {
  brillo.box('#6d4334', [0.045, 0.62, 0.03], [fx, fy - 0.22, 0.02]);
  brillo.rod(HIERRO, [fx, fy - 0.02, 0.02], [fx, fy - 0.02, fz], 0.014);
  for (const [z, q] of [[0.14, 0.09], [0.36, 0.055]]) brillo.add(new THREE.TorusGeometry(q, 0.01, 4, 11), HIERRO, [fx, fy - 0.05 - q, z], [0, Math.PI / 2, 0]);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) brillo.rod(HIERRO, [fx + a * 0.09, fy, fz + b * 0.09], [fx + a * 0.17, fy + 0.42, fz + b * 0.17], 0.012, 4);
  brillo.box(HIERRO, [0.2, 0.03, 0.2], [fx, fy, fz]);
  brillo.add(new THREE.ConeGeometry(0.29, 0.2, 4), HIERRO, [fx, fy + 0.52, fz], [0, Math.PI / 4, 0]);
  brillo.rod(HIERRO, [fx, fy + 0.6, fz], [fx, fy + 0.74, fz], 0.03, 6);
  put(new THREE.CylinderGeometry(0.19, 0.11, 0.38, 4).rotateY(Math.PI / 4).translate(fx, fy + 0.21, fz), farol(), false);
}

const bar: Fachada = {
  at: [104.03, -32.48], tono: CAL,
  bombillas: [[104.29, -33.44]],
  obstaculo: [101.72, -33.62, 101.82, -33.6, 101.8, -33.5, 101.7, -33.52], // el poste de la señal
  night(k) { letrero().emissiveIntensity = k * 0.85; farol().emissiveIntensity = k * 1.8; },
  build(w) {
    const { L, B, T, group, put, luz } = marco(w, 2.2);
    const mate = merge(), brillo = merge(), rojo = merge(), r = recortes(), sello = recortes();
    const V: Rect = [0.2, 1.38, 1.5, 2.14], P: Rect = [1.56, 2.88, B, 2.2], C1: Rect = [1.27, 2.27, 5.48, 7.55], C2: Rect = [1.4, 2.34, 8.32, 10.3], chica: Rect = [3.36, 3.88, 6.55, 7.25];

    // El bar: crema con zócalo rojo, ventana con malla y puerta de ballesta.
    const G = 3.12;
    const bajo = merge();
    pared(bajo, CREMA, L, B, G, [V, P]);
    put(bajo.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    for (const [x0, x1] of [[0, P[0]], [P[1], L]]) mate.box(ROJO, [x1 - x0, 0.95 - B, 0.012], [(x0 + x1) / 2, (0.95 + B) / 2, 0.006]);
    for (const [h, F] of [[V, 0.2], [P, 0.32]] as const) {
      const [x0, x1, y0, y1] = h, y = (y0 + y1) / 2, x = (x0 + x1) / 2;
      for (const [q, s] of [[x0, 1], [x1, -1]]) mate.quad('#e6c68e', F, y1 - y0, [q, y, -F / 2], [0, (s * Math.PI) / 2, 0]);
      mate.quad('#d9b87f', x1 - x0, F, [x, y1, -F / 2], [Math.PI / 2, 0, 0]);
      mate.quad('#d9b87f', x1 - x0, F, [x, y0, -F / 2], [-Math.PI / 2, 0, 0]);
    }
    for (const s of [P[0], P[1]]) mate.box(ROJO, [0.012, 0.95 - B, 0.32], [s, (0.95 + B) / 2, -0.16]);
    mate.box('#a89c8a', [P[1] - P[0], 0.06 - B, 0.36], [(P[0] + P[1]) / 2, (0.06 + B) / 2, -0.16]);
    r.add(MALLA, V[1] - V[0], V[3] - V[2], [(V[0] + V[1]) / 2, (V[2] + V[3]) / 2, -0.19]);
    r.add(BALLESTA, P[1] - P[0], P[3] - 0.06, [(P[0] + P[1]) / 2, (P[3] + 0.06) / 2, -0.29]);
    r.add(PLACA, 0.19, 0.26, [2.22, 2.56, 0.01]);
    for (const x of [4.02, 4.2]) mate.box('#dcc59a', [0.15, 0.16, 0.015], [x, 2.2, 0.008]);

    // Rótulo de dos caras, en su brazo.
    const RX = 1.44, RZ = 0.68, RY = 3.12, silueta = new THREE.Shape().moveTo(-0.33, -0.44).lineTo(0.33, -0.44).lineTo(0.33, -0.25).lineTo(0.4, -0.2).lineTo(0.4, -0.08).lineTo(0.3, 0).lineTo(0.3, 0.13).absarc(0, 0.13, 0.3, 0, Math.PI, false)
      .lineTo(-0.3, 0).lineTo(-0.4, -0.08).lineTo(-0.4, -0.2).lineTo(-0.33, -0.25).closePath();
    mate.add(new THREE.ExtrudeGeometry(silueta, { depth: 0.13, bevelEnabled: false, curveSegments: 14 }), ROJO, [RX - 0.065, RY, RZ], [0, Math.PI / 2, 0]);
    mate.box(ROJO, [0.09, 0.3, 0.32], [RX, RY - 0.08, 0.16]);
    for (const s of [-1, 1]) sello.add(ROTULO, 0.83, 0.91, [RX + s * 0.07, RY, RZ], [0, (s * Math.PI) / 2, 0]);
    put(sello.done(), letrero(), false);
    luz(RX, RY, 1, '#ff9a86', 0.4);

    // La franja de las máquinas.
    const F1 = 5.2;
    put(placa([0, L, G, F1], 0), new THREE.MeshLambertMaterial({ map: manchas() }), false);
    maquina(mate, brillo, r, 0.57, 3.9);
    maquina(mate, brillo, r, 3.62, 3.92);
    aparato(mate, brillo, 1.52, 4.86, 0.92);
    mate.box('#b4bfc2', [0.6, 0.62, 0.62], [2.52, 4.84, 0.42]); // extractor
    brillo.box('#20282c', [0.38, 0.28, 0.02], [2.52, 4.93, 0.73]);
    mate.box('#93a3a8', [0.42, 0.03, 0.05], [2.52, 5.08, 0.74]);
    for (const x of [2.28, 2.76]) mate.box('#cfc9b6', [0.05, 0.05, 0.74], [x, 4.5, 0.37]);
    const fx = 2.3;
    farolPared(brillo, put, fx, 3.86, 0.95);
    const cable = (pts: V[]) => pts.slice(1).forEach((p, i) => brillo.rod('#33322f', pts[i], p, 0.011, 4));
    cable([[fx + 0.03, 3.7, 0.02], [fx + 0.05, 3.2, 0.02], [3.7, 3.22, 0.02], [3.85, 3.5, 0.02]]);
    for (const [q, k] of [[4.22, 0.1], [4.34, 0.16], [4.45, 0.05]]) cable([[4.1, 5.3, 0.03], [q, 4.5, 0.04], [q + k, 3.7, 0.05], [L, 3.15, 0.04]]);

    // Las dos plantas de vivienda: balcones y huecos con recerco de ladrillo.
    const arriba = merge();
    pared(arriba, CAL, L, F1, T, [C1, C2, chica]);
    for (const h of [C1, C2]) {
      const x = (h[0] + h[1]) / 2, a = h[1] - h[0];
      hueco(mate, brillo, h, '#c98a6c', '#d3b184', 1);
      for (const q of [h[0] - 0.08, h[1] + 0.08]) rojo.box('#ffffff', [0.16, h[3] - h[2], 0.05], [q, (h[2] + h[3]) / 2, 0.025]);
      rojo.box('#ffffff', [a + 0.32, 0.24, 0.05], [x, h[3] + 0.12, 0.025]);
      rojo.box('#ffffff', [a + 0.4, 0.07, 0.1], [x, h[3] + 0.27, 0.05]);
    }
    hueco(mate, brillo, chica, '#dcc9a0', '#ffffff', 0);
    brillo.box('#d8dcd8', [0.44, 0.44, 0.02], [3.62, 6.83, -0.12]);
    balcon(mate, brillo, 0.02, 3.45, 5.48);
    balcon(mate, brillo, 0.24, 3.4, 8.32);
    tejas(mate, 3.62, L, 8.1, 0.32);
    tejas(mate, 0, L, T, 0.36);
    mate.rod('#dedfdf', [L - 0.07, 3.2, 0.05], [L - 0.07, 7.9, 0.05], 0.03, 6);

    put(arriba.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));

    // Señal de la esquina, en su poste, de cara a quien baja.
    const sx = -0.08, sz = 0.45;
    mate.rod('#a5a9aa', [sx, B, sz], [sx, 2.95, sz], 0.035, 7);
    brillo.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 22), '#8d9294', [sx + 0.045, 2.68, sz], [0, 0, Math.PI / 2]);
    brillo.box('#8d9294', [0.02, 0.44, 0.58], [sx + 0.045, 2.12, sz]);
    r.add(PROHIBIDO, 0.6, 0.6, [sx + 0.058, 2.68, sz], [0, Math.PI / 2, 0]);
    r.add(CARGA, 0.58, 0.44, [sx + 0.058, 2.12, sz], [0, Math.PI / 2, 0]);

    put(r.done(), chapas());
    put(enMetros(rojo.done()), ladrillo());
    cerrar(put, mate, brillo);
    return group;
  },
};
export const farol = unico(() => new THREE.MeshLambertMaterial({ color: '#d9d4c6', emissive: '#ffc778', emissiveIntensity: 0 }));

export const CUEVA: Fachada[] = [bar];
