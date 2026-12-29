/** Covirán de la Gran Vía, 24 (24A en el Catastro), modelado a mano con las capturas que pasó el mantenedor (mayo de 2026). Medidas a ojo.
 *  El bodegón del cartel es un dibujo propio, no la foto original. Que los rótulos se iluminen de noche es supuesto. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lienzo, marco, pared, placa, type Rect } from './fachada';
import { merge } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

const PUERTA: Rect = [1.95, 4.55, 0.12, 2.5], VENTANA: Rect = [2.75, 4.15, 3.95, 5.25];
const VERDE = '#0f8a42', GRIS = '#474a57';

/** El nombre en cursiva gruesa, con el punto rojo de la i. */
function nombre(c: CanvasRenderingContext2D, x: number, y: number, px: number, color: string, punto = '#d7263d') {
  c.font = `italic 900 ${px}px system-ui, sans-serif`;
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const w = c.measureText('COVıRAN').width, i = x - w / 2 + c.measureText('COV').width + c.measureText('ı').width / 2;
  c.fillStyle = c.strokeStyle = color; c.lineWidth = px * 0.06; c.lineJoin = 'round'; // más gruesa donde no haya letra negra
  c.fillText('COVıRAN', x - w / 2, y); c.strokeText('COVıRAN', x - w / 2, y);
  c.fillStyle = punto; c.beginPath(); c.arc(i + px * 0.12, y - px * 0.72, px * 0.1, 0, 7); c.fill();
}

const rotulo = () => lienzo(1024, 224, (c) => {
  c.fillStyle = VERDE; c.fillRect(0, 0, 1024, 224);
  c.fillStyle = '#f5f6f4'; c.beginPath(); c.moveTo(120, 40); c.lineTo(940, 40); c.lineTo(900, 224); c.lineTo(80, 224); c.fill();
  nombre(c, 512, 190, 142, VERDE);
});
const banderola = () => lienzo(256, 224, (c) => {
  c.fillStyle = '#f5f6f4'; c.fillRect(0, 0, 256, 224);
  c.fillStyle = VERDE; c.fillRect(0, 164, 256, 60);
  nombre(c, 128, 106, 46, VERDE);
  c.fillStyle = '#fff'; c.font = '600 25px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('www.coviran.es', 128, 202);
});
const toldo = () => lienzo(1024, 160, (c) => {
  c.fillStyle = VERDE; c.fillRect(0, 0, 1024, 160);
  c.fillStyle = '#f1f2ef'; c.fillRect(360, 0, 304, 160);
  nombre(c, 512, 106, 58, VERDE);
});
const horario = () => lienzo(192, 256, (c) => {
  c.fillStyle = '#eceef0'; c.fillRect(0, 0, 192, 256);
  c.fillStyle = '#30343a'; c.font = '700 26px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('HORARIO', 96, 38);
  c.fillStyle = '#8b9097'; for (const [y, w] of [[60, 120], [86, 96], [112, 96], [144, 84], [170, 96]]) c.fillRect(96 - w / 2, y, w, 9);
  c.fillStyle = VERDE; c.fillRect(0, 198, 192, 58); nombre(c, 96, 238, 33, '#fff', '#fff');
});
const bodegon = () => lienzo(256, 352, (c) => {
  c.fillStyle = '#f3efe6'; c.fillRect(0, 0, 256, 352);
  const bola = (x: number, y: number, r: number, color: string) => {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#fff6e0'); g.addColorStop(0.25, color); g.addColorStop(1, color);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  };
  for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#4f8f3a' : '#6fae4a'; c.beginPath(); c.ellipse(92 + (i * 37) % 70, 44 + (i * 23) % 60, 17, 7, i, 0, 7); c.fill(); }
  bola(196, 62, 46, '#e0a92e'); bola(150, 92, 40, '#b3372a');
  c.strokeStyle = '#e3bd57'; c.lineWidth = 5;
  for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(182 + (i % 4) * 6, 162 + (i % 5) * 7, 52 - i * 2, 34 - i, i * 0.4, 0, 7); c.stroke(); }
  bola(66, 176, 33, '#cf3323'); bola(112, 140, 25, '#d8432c'); bola(96, 214, 24, '#c92e20'); bola(48, 128, 17, '#e9dfc8');
  bola(204, 252, 38, '#c9762f'); bola(148, 246, 24, '#dca54e'); bola(112, 270, 17, '#8a5a33'); bola(150, 294, 16, '#7a4c2a');
  bola(82, 262, 11, '#6d4226'); bola(182, 310, 13, '#d9b06a'); bola(66, 292, 9, '#8a5a33');
});

const noche: { m: THREE.MeshLambertMaterial; k: number }[] = [];
/** Rótulo pintado que de noche se ilumina `k`. */
function luminoso(map: THREE.Texture, k: number) {
  const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 });
  noche.push({ m, k });
  return m;
}

export const coviran: Fachada = {
  at: [146.63, 37.5],
  night(k) { for (const l of noche) l.m.emissiveIntensity = k * l.k; },
  build(w) {
    const { L, B, T, group, put, suelo, luz } = marco(w, 3.2);
    const mate = merge(), brillo = merge(); // lo pintado y lo que brilla (hierro, chapa)
    const [p0, p1, q0, q1] = PUERTA, pm = (p0 + p1) / 2, pw = p1 - p0;
    const [v0, v1, u0, u1] = VENTANA, vm = (v0 + v1) / 2, vy = (u0 + u1) / 2, vw = v1 - v0, vh = u1 - u0;

    pared(mate, '#f2f2f0', L, B, T, [[p0, p1, B, q1], VENTANA]);
    // Zócalo gris y franja verde de lado a lado.
    for (const [x0, x1] of [[0, p0], [p1, L]]) {
      mate.box(GRIS, [x1 - x0, 0.78 - B, 0.04], [(x0 + x1) / 2, (0.78 + B) / 2, 0.02]);
      mate.quad('#5b9a7a', x1 - x0, 0.55, [(x0 + x1) / 2, 2.95, 0.006]);
    }
    mate.box('#3e414d', [0.01, 0.78, 0.045], [0.95, 0.38, 0.022]);

    // Entrada: escalón de barro, jambas y persiana metálica bajada, como en las fotos.
    const F = 0.24;
    mate.box('#a8653f', [pw, q0 - B, F + 0.06], [pm, (q0 + B) / 2, 0.03 - F / 2]);
    for (const [x, s] of [[p0, 1], [p1, -1]]) mate.quad('#dfe0de', F, q1 - B, [x, (q1 + B) / 2, -F / 2], [0, (s * Math.PI) / 2, 0]);
    mate.quad('#c9cac8', pw, F, [pm, q1, -F / 2], [Math.PI / 2, 0, 0]);
    brillo.quad('#8f9294', pw, q1 - q0, [pm, (q0 + q1) / 2, -F + 0.02]);
    for (let y = q0 + 0.05; y < q1; y += 0.085) brillo.box('#a9acae', [pw, 0.05, 0.02], [pm, y, -F + 0.025]);
    brillo.box('#6e7174', [pw, 0.07, 0.04], [pm, q0 + 0.035, -F + 0.03]);

    // Rótulo, banderola y toldo recogido.
    const caja: Rect = [1.78, 4.72, 2.62, 3.25];
    mate.box(VERDE, [caja[1] - caja[0], caja[3] - caja[2], 0.12], [(caja[0] + caja[1]) / 2, (caja[2] + caja[3]) / 2, 0.06]);
    mate.box('#0c7437', [caja[1] - caja[0] + 0.06, 0.05, 0.2], [(caja[0] + caja[1]) / 2, caja[3] + 0.02, 0.1]);
    put(placa(caja, 0.125), luminoso(rotulo(), 0.95), false);
    luz((caja[0] + caja[1]) / 2, 2.9, 0.6, '#2fe07c');
    luz(1.42, 3.8, 0.7, '#8fffc0', 0.5);
    const t0 = 1.68, t1 = 4.88, sale = 0.5, alto = 2.66, bajo = 2.46, falda = 0.17, n = 40;
    const lona = new THREE.PlaneGeometry(t1 - t0, 1, n, 2), pos = lona.getAttribute('position');
    for (let j = 0; j < 3; j++)
      for (let i = 0; i <= n; i++) // arriba, borde y faldón con ondas
        pos.setXYZ(j * (n + 1) + i, t0 + ((t1 - t0) * i) / n,
          j === 0 ? alto : j === 1 ? bajo : bajo - falda + 0.03 * Math.abs(Math.sin((i / n) * Math.PI * 10)), j === 0 ? 0.14 : sale);
    lona.computeVertexNormals();
    // La franja blanca con el nombre cae sobre todo en el faldón, que es lo que se ve de frente.
    const uv = lona.getAttribute('uv');
    for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) uv.setY(j * (n + 1) + i, [1, 0.8, 0.12][j]);
    put(lona, new THREE.MeshLambertMaterial({ map: toldo(), side: THREE.DoubleSide }));
    for (const x of [t0 + 0.04, t1 - 0.04]) {
      const largo = Math.hypot(sale, 0.75);
      brillo.box('#e4e5e6', [0.025, largo, 0.025], [x, bajo - 0.375, sale / 2], [Math.atan2(sale, 0.75), 0, 0]);
    }
    brillo.box('#e4e5e6', [t1 - t0, 0.035, 0.035], [(t0 + t1) / 2, bajo, sale]);

    const bx = 1.42, by: [number, number] = [3.5, 4.15], bz: [number, number] = [0.16, 0.9];
    mate.box(VERDE, [0.15, by[1] - by[0], bz[1] - bz[0]], [bx, (by[0] + by[1]) / 2, (bz[0] + bz[1]) / 2]);
    for (const y of [3.65, 4]) brillo.box('#5d6164', [0.03, 0.03, 0.18], [bx, y, 0.08]);
    put(mergeGeometries([-1, 1].map((s) => new THREE.PlaneGeometry(bz[1] - bz[0] - 0.05, by[1] - by[0] - 0.05).rotateY((s * Math.PI) / 2)
      .translate(bx + s * 0.078, (by[0] + by[1]) / 2, (bz[0] + bz[1]) / 2)))!, luminoso(banderola(), 1), false);

    // Aire acondicionado con su ventilador, caja de luz y cables.
    brillo.box('#e3e4e3', [0.92, 0.62, 0.34], [0.62, 3.12, 0.3]);
    const aspas = new THREE.CircleGeometry(0.25, 24).translate(0.52, 3.12, 0.475);
    put(aspas, new THREE.MeshLambertMaterial({ map: lienzo(128, 128, (c) => {
      c.fillStyle = '#5a5d5f'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#a9acad'; c.lineWidth = 2;
      for (let r = 8; r < 64; r += 7) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); }
      c.fillStyle = '#d8dad9'; c.beginPath(); c.arc(64, 64, 10, 0, 7); c.fill();
    }) }), false);
    for (const x of [0.3, 0.94]) brillo.box('#cfd0ce', [0.04, 0.04, 0.44], [x, 2.79, 0.22]);
    mate.box('#dadbd9', [0.17, 0.22, 0.09], [1.38, 3.02, 0.045]);
    for (const [y, z] of [[3.33, 0.03], [3.36, 0.045], [3.39, 0.03]]) mate.box('#3a3c3e', [L, 0.018, 0.018], [L / 2, y, z]);
    mate.box('#e6e6e4', [0.035, 2.6, 0.035], [0.1, 1.4, 0.05]);

    // Carteles de la pared.
    put(placa([0.45, 1.45, 0.98, 2.35], 0.02), new THREE.MeshLambertMaterial({ map: bodegon() }), false);
    mate.box(VERDE, [0.27, 0.19, 0.015], [1.72, 1.78, 0.01]);
    mate.box('#eceeed', [0.27, 0.22, 0.015], [1.72, 1.56, 0.01]);
    put(placa([4.93, 5.55, 1.2, 2.05], 0.015), new THREE.MeshLambertMaterial({ map: horario() }), false);

    // Ventana corredera con su reja.
    for (const [x, s] of [[v0, 1], [v1, -1]]) mate.quad('#dcdcda', 0.16, vh, [x, vy, -0.08], [0, (s * Math.PI) / 2, 0]);
    mate.quad('#cfcfcd', vw, 0.16, [vm, u1, -0.08], [Math.PI / 2, 0, 0]);
    mate.quad('#e4e4e2', vw, 0.16, [vm, u0, -0.08], [-Math.PI / 2, 0, 0]);
    const vidrio = new THREE.MeshLambertMaterial({ color: '#3b4a5e' });
    vidrio.userData.luz = 'vidrio';
    put(placa(VENTANA, -0.15), vidrio, false);
    for (const x of [v0 + 0.03, vm, v1 - 0.03]) mate.box('#eceeee', [0.06, vh, 0.04], [x, vy, -0.13]);
    for (const y of [u0 + 0.03, u1 - 0.03]) mate.box('#eceeee', [vw, 0.06, 0.04], [vm, y, -0.13]);
    const reja = '#33363b';
    for (let k = 0; k <= 11; k++) brillo.box(reja, [0.018, vh + 0.12, 0.018], [v0 - 0.06 + ((vw + 0.12) * k) / 11, vy, 0.1]);
    for (const y of [u0 - 0.06, vy, u1 + 0.06]) brillo.box(reja, [vw + 0.14, 0.03, 0.025], [vm, y, 0.1]);
    for (const x of [v0 - 0.06, v1 + 0.06]) for (const y of [u0 + 0.15, u1 - 0.15]) brillo.box(reja, [0.025, 0.025, 0.1], [x, y, 0.05]);

    // Canalón con su rebosadero y las dos placas solares del alero.
    brillo.box('#85898b', [L, 0.13, 0.14], [L / 2, T - 0.05, 0.07]);
    brillo.box('#9b9fa1', [0.09, 0.09, 0.42], [1.95, T - 0.1, 0.2]);
    // Miran al sur: desde la calle se ve el revés, con el canto alto hacia fuera.
    const giro = 0.62;
    for (const x of [0.7, 1.7]) {
      brillo.box('#c3c8cb', [0.98, 0.035, 1.5], [x, T + 0.86, -0.72], [-giro, 0, 0]);
      brillo.quad('#1c2536', 0.92, 1.44, [x, T + 0.86 + 0.02 * Math.cos(giro), -0.72 - 0.02 * Math.sin(giro)], [-Math.PI / 2 - giro, 0, 0]);
    }
    for (const x of [0.4, 2]) {
      brillo.box('#d3d6d8', [0.035, 1.25, 0.035], [x, T + 0.62, -0.15]);
      brillo.box('#d3d6d8', [0.035, 0.035, 1.3], [x, T + 0.3, -0.75]);
    }

    // El suelo de la calle no se toca: solo la plancha de la entrada.
    brillo.box('#3a342f', [0.95, 0.05, 0.5], [4, suelo(4, 0.4) + 0.12, 0.42]);
    put(mate.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    put(brillo.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'metal'));
    return group;
  },
};
