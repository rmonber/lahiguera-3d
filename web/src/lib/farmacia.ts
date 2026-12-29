/** Farmacia de Ramón y Cajal, 23, modelada a mano según las fotos que pasó el mantenedor (2026); la planta alta y las
 *  distancias entre huecos, según la foto de fachada del Catastro (2015). Las fotos no están en el
 *  proyecto. Medidas a ojo. Todo en coordenadas de la pared: x = metros desde su izquierda, y = altura sobre la acera de la
 *  entrada, z = salida hacia la calle. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { merge } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

type Rect = [x0: number, x1: number, y0: number, y1: number];
const ENTRADA: Rect = [1, 2.75, 0, 2.42], PORTAL: Rect = [4.2, 5.45, 0.05, 2.45];
const HUECOS: Rect[] = [ENTRADA, PORTAL, [1.35, 2.45, 3.95, 6.15], [4.25, 5.4, 3.95, 6.15]];
const MORADO = '#7d5fa8';

function lienzo(w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  pinta(cv.getContext('2d')!);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
const azar = (i: number) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

/** Rótulo claro con la cruz morada de cuatro piezas. */
const rotulo = () => lienzo(1024, 288, (c) => {
  c.fillStyle = '#f3f3f6'; c.fillRect(0, 0, 1024, 288);
  c.fillStyle = MORADO;
  for (const [x, y, w, h, a] of [[92, 48, 60, 96, 1], [156, 88, 92, 60, 0.7], [44, 148, 92, 60, 0.7], [140, 152, 60, 96, 1]]) { c.globalAlpha = a; c.fillRect(x, y, w, h); }
  c.globalAlpha = 1;
  c.textBaseline = 'middle';
  c.font = '600 118px system-ui, sans-serif'; c.fillText('FARMACIA', 296, 116, 690);
  c.font = '500 62px system-ui, sans-serif'; c.fillText('PILAR LANAGRÁN', 300, 212, 680);
});

/** Puertas correderas de cristal con carpintería blanca y las estanterías detrás. */
const entrada = () => lienzo(512, 640, (c) => {
  c.fillStyle = '#eceef0'; c.fillRect(0, 0, 512, 640);
  const vidrio = (x: number, y: number, w: number, h: number, balda: boolean) => {
    c.fillStyle = '#20262b'; c.fillRect(x, y, w, h);
    if (!balda) return;
    for (let k = 0; k < 6; k++) {
      const v = y + 90 + k * 78;
      c.fillStyle = '#5a5148'; c.fillRect(x, v, w, 5);
      for (let i = 0; i * 17 < w - 20; i++) {
        c.fillStyle = ['#c9cfd2', '#8f7bb0', '#6f9a8b', '#d9c9a8', '#9aa7b3'][Math.floor(azar(i + k * 31 + x) * 5)];
        c.globalAlpha = 0.55; c.fillRect(x + 8 + i * 17, v - 34 + azar(i * 7 + k) * 12, 12, 34 - azar(i * 7 + k) * 12); c.globalAlpha = 1;
      }
    }
  };
  vidrio(18, 40, 50, 380, false); vidrio(18, 452, 50, 170, false);
  vidrio(444, 40, 50, 380, false); vidrio(444, 452, 50, 170, false);
  vidrio(90, 36, 158, 590, true); vidrio(264, 36, 158, 590, true);
  c.fillStyle = '#2a2c30'; c.fillRect(244, 0, 24, 18); // sensor
});

const noche: { m: THREE.MeshLambertMaterial; k: number }[] = [];

export const farmacia: Fachada = {
  at: [60.92, -54.55],
  night(k) { for (const l of noche) l.m.emissiveIntensity = k * l.k; },
  build({ a, c, bot, top, height }) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L;
    const suelo = (x: number, z: number) => height(a[0] + ux * x + uy * z, a[1] + uy * x - ux * z);
    const y0 = suelo(2, 0.4), T = top - y0, B = bot - y0;
    const group = new THREE.Group();
    group.position.set(a[0], y0, -a[1]);
    group.rotation.y = Math.atan2(uy, ux);
    const put = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
      const o = new THREE.Mesh(g, m);
      o.castShadow = shadow; o.receiveShadow = true;
      group.add(o);
    };
    const mate = merge(), brillo = merge(); // lo pintado y lo que brilla (madera, hierro, chapa)
    const placa = (r: Rect, z: number) => new THREE.PlaneGeometry(r[1] - r[0], r[3] - r[2]).translate((r[0] + r[1]) / 2, (r[2] + r[3]) / 2, z);

    // Pared encalada, con sus huecos.
    const xs = [...new Set([0, L, ...HUECOS.flatMap((h) => [h[0], h[1]])])].sort((p, q) => p - q);
    const ys = [...new Set([B, T, ...HUECOS.flatMap((h) => [h[2], h[3]])])].sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < ys.length; j++) {
        const x = (xs[i] + xs[i - 1]) / 2, y = (ys[j] + ys[j - 1]) / 2;
        if (HUECOS.some((h) => x > h[0] && x < h[1] && y > h[2] && y < h[3])) continue;
        mate.quad('#f4f2ec', xs[i] - xs[i - 1], ys[j] - ys[j - 1], [x, y, 0]);
      }

    // Piedra arenisca: zócalo, esquinas y recercos en dientes de sierra.
    let n = 0;
    const sillar = (x0: number, x1: number, y: number, h: number, z = 0.05) => {
      const t = 0.9 + azar(n++) * 0.2, color = new THREE.Color('#d2b88a').multiplyScalar(t);
      if (x1 - x0 > 0.02) mate.box(`#${color.getHexString()}`, [x1 - x0 - 0.012, h - 0.012, z], [(x0 + x1) / 2, y + h / 2, z / 2]);
    };
    const H = 0.33, zocalo = 1.15;
    for (const [x0, x1] of [[0, ENTRADA[0]], [ENTRADA[1], PORTAL[0]], [PORTAL[1], L]]) {
      mate.quad('#b39a6e', x1 - x0, zocalo - B, [(x0 + x1) / 2, (zocalo + B) / 2, 0.03]); // junta
      for (let y = zocalo - H, f = 0; y > B - H; y -= H, f++) {
        const w = 0.52, from = x0 - (f % 2) * w / 2;
        for (let x = from; x < x1; x += w) sillar(Math.max(x, x0), Math.min(x + w, x1), y, H);
      }
      mate.box('#dcc598', [x1 - x0, 0.05, 0.08], [(x0 + x1) / 2, zocalo + 0.025, 0.04]);
    }
    for (let y = zocalo + 0.05, f = 0; y < T - 0.1; y += H, f++) {
      const w = f % 2 ? 0.26 : 0.42, h = Math.min(H, T - y);
      sillar(0, w, y, h); sillar(L - w, L, y, h);
    }
    for (const [i, h] of HUECOS.entries()) {
      const from = i < 2 ? zocalo + 0.05 : h[2];
      for (let y = from, f = 0; y < h[3]; y += H, f++) {
        const w = f % 2 ? 0.14 : 0.27, alto = Math.min(H, h[3] - y);
        sillar(h[0] - w, h[0], y, alto); sillar(h[1], h[1] + w, y, alto);
      }
      const ancho = h[1] - h[0] + 0.4, k = Math.round(ancho / 0.42);
      for (let j = 0; j < k; j++) sillar(h[0] - 0.2 + (ancho * j) / k, h[0] - 0.2 + (ancho * (j + 1)) / k, h[3], j % 2 ? 0.2 : 0.29);
      // Jambas, techo y suelo del hueco.
      const F = i ? 0.2 : 0.95, y = (h[2] + h[3]) / 2, x = (h[0] + h[1]) / 2;
      for (const [q, s] of [[h[0], 1], [h[1], -1]]) mate.quad('#c9ae7e', F, h[3] - h[2], [q, y, -F / 2], [0, (s * Math.PI) / 2, 0]);
      mate.quad('#a88c5c', h[1] - h[0], F, [x, h[3], -F / 2], [Math.PI / 2, 0, 0]);
      mate.quad(i ? '#8d8a84' : '#3c3f44', h[1] - h[0], F, [x, h[2] + 0.005, -F / 2], [-Math.PI / 2, 0, 0]);
    }

    // Entrada: cajón de la persiana metálica y puertas de cristal.
    const em = (ENTRADA[0] + ENTRADA[1]) / 2, ea = ENTRADA[1] - ENTRADA[0];
    brillo.box('#8d9095', [ea, 0.12, 0.1], [em, 2.36, -0.24]);
    for (const y of [2.32, 2.36, 2.4]) brillo.box('#b9bcc0', [ea, 0.01, 0.11], [em, y, -0.236]);
    // Cancela: a los lados, cristal con marco blanco; y la papelera.
    for (const [x, s] of [[ENTRADA[0] + 0.02, 1], [ENTRADA[1] - 0.02, -1]]) {
      mate.quad('#eceef0', 0.62, 2.3, [x, 1.15, -0.64], [0, (s * Math.PI) / 2, 0]);
      for (const [y, h] of [[1.62, 1.1], [0.55, 0.8]]) brillo.box('#20262b', [0.01, h, 0.46], [x + s * 0.004, y, -0.64]);
    }
    brillo.box('#9a9da1', [0.2, 0.36, 0.2], [ENTRADA[1] - 0.16, 0.18, -0.78]);
    const puertas = new THREE.MeshLambertMaterial({ map: entrada(), emissive: '#fff1d8', emissiveIntensity: 0 });
    puertas.emissiveMap = puertas.map;
    put(placa(ENTRADA, -0.94), pulir(puertas, 'azulejo'), false);

    // Puerta de madera del 23, con cuarterones.
    const [p0, p1, q0, q1] = PORTAL, pm = (p0 + p1) / 2;
    brillo.box('#5b3519', [p1 - p0, q1 - q0, 0.06], [pm, (q0 + q1) / 2, -0.17]);
    for (const x of [p0 + 0.34, p1 - 0.34])
      for (const [y, h] of [[0.42, 0.5], [1.1, 0.55], [1.86, 0.62]]) {
        brillo.box('#744723', [0.44, h, 0.03], [x, y, -0.13]);
        brillo.box('#4a2a13', [0.24, 0.24, 0.03], [x, y, -0.112], [0, 0, Math.PI / 4]);
      }
    brillo.box('#2e190c', [0.02, q1 - q0, 0.02], [pm, (q0 + q1) / 2, -0.135]);
    brillo.box('#c9a24a', [0.05, 0.16, 0.05], [pm + 0.1, 1.12, -0.11]);

    // Balcón corrido y persianas de la planta alta.
    for (const [x0, x1, y, h] of HUECOS.slice(2)) {
      brillo.box('#4d2f22', [x1 - x0, h - y, 0.05], [(x0 + x1) / 2, (y + h) / 2, -0.14]);
      for (let v = y + 0.1; v < h; v += 0.1) brillo.box('#3c241a', [x1 - x0, 0.012, 0.012], [(x0 + x1) / 2, v, -0.112]);
    }
    const [b0, b1, fondo] = [0.95, 5.95, 0.55], bm = (b0 + b1) / 2, negro = '#1b1d20';
    // La losa, moldurada, con el resalte que tiene sobre la entrada.
    for (const [w, h, y, f, x] of [[b1 - b0, 0.09, 3.905, fondo, bm], [b1 - b0 - 0.12, 0.07, 3.825, fondo - 0.07, bm], [b1 - b0 - 0.26, 0.09, 3.745, fondo - 0.17, bm],
      [1.95, 0.092, 3.905, fondo + 0.12, b0 + 0.97], [1.83, 0.072, 3.825, fondo + 0.05, b0 + 0.97], [1.69, 0.092, 3.745, fondo - 0.05, b0 + 0.97]])
      mate.box('#efece4', [w, h, f], [x, y, f / 2]);
    // Cables trenzados que cruzan la fachada por debajo.
    for (const [y, z] of [[3.6, 0.04], [3.565, 0.06], [3.63, 0.05]]) mate.box('#cfccc4', [L - 0.1, 0.022, 0.022], [L / 2, y, z]);
    for (let x = b0 + 0.05; x < b1; x += 0.123) {
      brillo.box(negro, [0.016, 0.95, 0.016], [x, 4.43, fondo - 0.05]);
      brillo.box(negro, [0.04, 0.09, 0.04], [x, 4.42, fondo - 0.05]);
    }
    for (const x of [b0 + 0.05, b1 - 0.05]) for (let z = 0.08; z < fondo - 0.1; z += 0.12) brillo.box(negro, [0.016, 0.95, 0.016], [x, 4.43, z]);
    for (const y of [4.02, 4.92]) {
      brillo.box(negro, [b1 - b0 - 0.08, 0.035, 0.04], [bm, y, fondo - 0.05]);
      for (const x of [b0 + 0.05, b1 - 0.05]) brillo.box(negro, [0.04, 0.035, fondo - 0.05], [x, y, (fondo - 0.05) / 2]);
    }

    // Cornisa.
    mate.box('#efece4', [L, 0.1, 0.16], [L / 2, T - 0.15, 0.08]);
    mate.box('#efece4', [L, 0.1, 0.28], [L / 2, T - 0.05, 0.14]);

    // Contador, registro y placa del 23.
    mate.box('#e9eaea', [0.24, 0.44, 0.07], [0.62, 1.42, 0.035]);
    mate.box('#5d5a4c', [0.11, 0.12, 0.02], [0.62, 1.53, 0.07]);
    brillo.box('#8f8d86', [0.34, 0.24, 0.02], [0.52, 0.5, 0.055]);
    brillo.box('#4a4684', [0.36, 0.25, 0.012], [0.6, 2.42, 0.01]); // avisos de alarma
    brillo.box('#d7d3e2', [0.012, 0.25, 0.014], [0.6, 2.42, 0.01]);
    const chapa = lienzo(128, 128, (g) => {
      g.fillStyle = '#eef0f1'; g.fillRect(0, 0, 128, 128); g.fillStyle = MORADO; g.fillRect(48, 18, 32, 32);
      g.font = '700 21px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('FARMACIA', 64, 78, 112); g.fillRect(28, 92, 72, 4); g.fillRect(36, 104, 56, 4);
    });
    put(placa([3.4, 3.62, 1.5, 1.72], 0.015), pulir(new THREE.MeshLambertMaterial({ map: chapa }), 'azulejo'), false);
    const numero = lienzo(96, 128, (g) => {
      g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, 96, 128); g.strokeStyle = '#2f4c86'; g.lineWidth = 6; g.strokeRect(6, 6, 84, 116);
      g.fillStyle = '#1b222b'; g.font = '700 60px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('23', 48, 67);
    });
    put(placa([pm - 0.1, pm + 0.1, 2.88, 3.14], 0.012), pulir(new THREE.MeshLambertMaterial({ map: numero }), 'azulejo'), false);

    // Rótulo luminoso.
    const caja: Rect = [0.86, 2.88, 2.76, 3.36];
    mate.box('#d9dade', [caja[1] - caja[0], caja[3] - caja[2], 0.11], [(caja[0] + caja[1]) / 2, (caja[2] + caja[3]) / 2, 0.065]);
    const cartel = new THREE.MeshLambertMaterial({ map: rotulo(), emissive: '#ffffff', emissiveIntensity: 0 });
    cartel.emissiveMap = cartel.map;
    put(placa(caja, 0.125), cartel, false);

    // Cruz verde en bandera, con luz por las dos caras.
    const cx = 0.42, cy = 3.72, cz = 0.78;
    for (const [h, w] of [[0.84, 0.3], [0.3, 0.84]]) brillo.box('#c4c9c8', [0.13, h, w], [cx, cy, cz]);
    brillo.box('#8b9092', [0.05, 0.05, 0.34], [cx, cy, 0.17]);
    const cruz = new THREE.MeshLambertMaterial({ color: '#4f6b5c', emissive: '#19e070', emissiveIntensity: 0.25 });
    const luces = [-1, 1].flatMap((s) => [[0.76, 0.22], [0.22, 0.76]].map(([h, w], i) =>
      new THREE.PlaneGeometry(w, h).rotateY((s * Math.PI) / 2).translate(cx + s * (0.068 + i * 0.001), cy, cz)));
    put(mergeGeometries(luces)!, cruz, false);

    // Rampa de la entrada: baldosa roja de botones.
    const rojo = lienzo(256, 128, (g) => {
      g.fillStyle = '#b85548'; g.fillRect(0, 0, 256, 128);
      for (let x = 8; x < 256; x += 16) for (let y = 8; y < 128; y += 16) { g.fillStyle = '#cf7160'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); }
      g.strokeStyle = '#7d3329'; g.lineWidth = 1.5;
      for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
      g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke();
    });
    const paso = new THREE.PlaneGeometry(1.75, 1.05, 4, 3).rotateX(-Math.PI / 2).translate(1.875, 0, 0.56), v = paso.getAttribute('position');
    for (let i = 0; i < v.count; i++) v.setY(i, suelo(v.getX(i), v.getZ(i)) - y0 + 0.13);
    paso.computeVertexNormals();
    const pisar = new THREE.MeshLambertMaterial({ map: rojo, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    pisar.userData.luz = 'suelo';
    put(paso, pisar, false);

    put(mate.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    put(brillo.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'oscuro'));
    noche.push({ m: cartel, k: 0.75 }, { m: cruz, k: 1.6 }, { m: puertas, k: 0.7 });
    return group;
  },
};
