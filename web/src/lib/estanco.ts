/** El estanco (Travesía Plaza) y el túnel que sale a la Plaza del 1 de Mayo por debajo de la casa, con las capturas que pasó el
 *  mantenedor (octubre de 2026). Medidas a ojo, en coordenadas de cada pared (ver fachada.ts). El suelo del túnel y la rampa de la
 *  plaza están en plaza-floor.ts. Supuesto: la fachada a la plaza (salvo el arco), el rótulo encendido de noche y, de la cochera
 *  de al lado, todo lo que queda a la derecha del portón. */
import * as THREE from 'three';
import { azar, cerrar, hueco, HIERRO, lienzo, marco, material, numero, pared, placa, reja, unico, type Piezas, type Rect } from './fachada';
import { merge, type V } from './geo';
import { farol, farolPared, tejas } from './cueva';
import type { Fachada } from './locales';
import { aparato, recortes, type Trozo } from './panaderia';
import { TUNEL } from './plaza-floor';

const CAL = '#f5f4f0', BARRO = '#ad6b47';
type P = [e: number, n: number];
const { S, u, ancho, largo } = TUNEL, NORTE: P = [-u[1], u[0]];
/** Un punto del túnel: `d` metros hacia la plaza y `l` desde su pared sur. */
const punto = (d: number, l: number): P => [S[0] + u[0] * d + NORTE[0] * l, S[1] + u[1] * d + NORTE[1] * l];
// Sus cuatro esquinas, sobre las dos fachadas de la casa.
const BOCA_N = punto(0.1, ancho), SALIDA_S = punto(largo - 0.01, 0), SALIDA_N = punto(largo - 0.12, ancho);
const ARRANQUE = 1.95, CLAVE = 2.55, N = 14; // del arco: alturas sobre la calle y tramos

// ---------- texturas
/** Azulejo de barro puesto en rombo: la imagen es un rombo entero (0,66 m). */
const baldosa = unico(() => material(lienzo(256, 256, (c) => {
  const rombo = (x: number, y: number, i: number) => {
    c.save(); c.beginPath(); c.moveTo(x, y - 126); c.lineTo(x + 126, y); c.lineTo(x, y + 126); c.lineTo(x - 126, y); c.closePath(); c.clip();
    c.fillStyle = '#cf8c61'; c.fillRect(x - 128, y - 128, 256, 256);
    for (let k = 0; k < 90; k++) { c.fillStyle = k % 2 ? 'rgba(226,164,118,.2)' : 'rgba(150,80,48,.16)'; c.beginPath(); c.arc(x - 128 + azar(k + i) * 256, y - 128 + azar(k + i + 200) * 256, 8 + azar(k + 400) * 26, 0, 7); c.fill(); }
    c.restore();
  };
  c.fillStyle = '#6b4433'; c.fillRect(0, 0, 256, 256);
  rombo(128, 128, 0);
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) rombo(x, y, 700);
})));
const adoquin = unico(() => Object.assign(material(lienzo(256, 256, (c) => {
  c.fillStyle = '#5f5a53'; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = Math.round(118 + azar(y * 7 + ((x + 4) % 4)) * 26); c.fillStyle = `rgb(${v},${v - 7},${v - 16})`; c.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 32 + 1.5, 61, 29); }
})), { userData: { luz: 'suelo' } }));

const ROTULO: Trozo = [0, 0, 1024, 344], LOTERIA: Trozo = [0, 352, 200, 416], AVISO: Trozo = [208, 352, 256, 288], HORARIO: Trozo = [472, 352, 256, 176], CORTINA: Trozo = [736, 352, 256, 512];
const dibujo = unico(() => lienzo(1024, 1024, (c) => {
  const en = ([x, y, w, h]: Trozo, f: () => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(); c.restore(); };
  const texto = (t: string, x: number, y: number, f: string, color: string, a: CanvasTextAlign = 'center') => { c.font = f; c.fillStyle = color; c.textAlign = a; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  /** Dibujos sencillos en lugar de los logotipos de cada sorteo. */
  const sorteo = (i: number, x: number, y: number, l: number, fondo: string, trazo: string) => {
    c.fillStyle = trazo; c.fillRect(x, y, l, l); c.fillStyle = fondo; c.fillRect(x + l * 0.07, y + l * 0.07, l * 0.86, l * 0.86);
    const m = x + l / 2, k = y + l / 2, r = l * 0.3; c.fillStyle = c.strokeStyle = ['#8d9298', '#c8343c', '#3f9a57', '#2f9150', '#b8333b', '#c23a42', '#b9353d'][i % 7]; c.lineWidth = l * 0.09;
    const bola = (a: number, b: number, q: number) => { c.beginPath(); c.arc(a, b, q, 0, 7); c.fill(); };
    if (i % 7 === 3) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bola(m + a * r * 0.5, k + b * r * 0.5, r * 0.5);
    else if (i % 7 === 5) { c.beginPath(); c.arc(m, k, r * 0.85, 0.7, 5.6); c.stroke(); bola(m + r * 0.25, k, r * 0.3); }
    else if (i % 7 === 6) { c.beginPath(); c.moveTo(m - r, k + r); c.lineTo(m + r, k - r); c.moveTo(m - r, k - r * 0.3); c.lineTo(m + r * 0.6, k + r * 0.5); c.stroke(); }
    else if (i % 7 === 0) for (let q = 0; q < 9; q++) bola(m + ((q % 3) - 1) * r * 0.7, k + (Math.floor(q / 3) - 1) * r * 0.7, r * 0.22);
    else { bola(m, k, r); c.fillStyle = 'rgba(255,255,255,.45)'; bola(m - r * 0.3, k - r * 0.3, r * 0.3); }
  };
  en(ROTULO, () => {
    c.fillStyle = '#eceae2'; c.fillRect(0, 0, 1024, 344);
    for (let i = 0; i < 7; i++) sorteo(i, 34 + i * 140, 26, 112, '#f7f6f1', '#4a4d50');
    c.fillStyle = '#8c2836'; c.fillRect(14, 172, 996, 160);
    c.fillStyle = '#e9b24a'; c.beginPath(); c.moveTo(110, 194); c.lineTo(262, 194); c.lineTo(262, 226); c.lineTo(214, 226); c.lineTo(214, 306); c.lineTo(176, 306); c.quadraticCurveTo(178, 262, 150, 250); c.quadraticCurveTo(112, 238, 110, 194); c.fill();
    c.fillRect(290, 292, 370, 9); c.fillRect(850, 292, 150, 9);
    texto('TABACOS', 300, 238, '800 104px system-ui, sans-serif', '#eebb55', 'left'); texto('Exp. nº 1', 755, 298, '700 34px system-ui, sans-serif', '#eebb55');
  });
  en(LOTERIA, () => {
    c.fillStyle = '#1d2a5c'; c.fillRect(0, 0, 200, 416);
    for (let i = 0; i < 4; i++) sorteo([4, 1, 2, 3][i], 22 + (i % 2) * 84, 16 + Math.floor(i / 2) * 84, 72, '#e9e8f0', '#e9e8f0');
    ['Loterías y', 'Apuestas del', 'Estado'].forEach((t, i) => texto(t, 14, 288 + i * 42, '700 29px system-ui, sans-serif', '#ffffff', 'left'));
  });
  en(AVISO, () => {
    c.fillStyle = '#17191c'; c.fillRect(0, 0, 256, 288); c.fillStyle = '#f0b429'; c.fillRect(20, 78, 216, 160);
    texto('ALARMA', 128, 42, '700 34px system-ui, sans-serif', '#f2f2f0'); texto('CONECTADA', 128, 120, '800 32px system-ui, sans-serif', '#17191c');
    c.fillStyle = '#6d5718'; for (const x of [52, 112, 172]) c.fillRect(x, 160, 32, 26); c.fillRect(46, 204, 164, 6);
  });
  en(HORARIO, () => { // ilegible en las fotos: solo el aspecto
    c.fillStyle = '#e7ebf0'; c.fillRect(0, 0, 256, 176); c.fillStyle = '#2d5a9c'; c.fillRect(8, 78, 240, 90); c.fillStyle = '#6e7a8a'; c.fillRect(80, 22, 150, 9); c.fillRect(80, 42, 120, 9); c.fillRect(20, 16, 42, 46);
    c.fillStyle = '#c4d6ec'; for (let i = 0; i < 4; i++) { c.fillRect(20, 92 + i * 18, 80, 8); c.fillRect(150, 92 + i * 18, 84, 8); }
  });
  en(CORTINA, () => {
    c.fillStyle = '#3c2f26'; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 38; i++) { const v = azar(i + 40); c.fillStyle = `rgb(${Math.round(104 + v * 34)},${Math.round(86 + v * 28)},${Math.round(70 + v * 24)})`; c.fillRect(i * 6.8, 0, 5.2 - (azar(i + 90) > 0.86 ? 3 : 0), 512); }
  });
}));
const carteles = unico(() => new THREE.MeshLambertMaterial({ map: dibujo() }));
const luminoso = unico(() => new THREE.MeshLambertMaterial({ map: dibujo(), emissive: '#ffffff', emissiveMap: dibujo(), emissiveIntensity: 0 }));

// ---------- piezas
/** Paños verticales con el pie y el remate a la altura que se diga, y la textura en metros. */
function zocalo(tramos: [a: V, b: V, ya: number, yb: number][]) {
  const pos: number[] = [], uv: number[] = [];
  let s = 0;
  for (const [a, b, ya, yb] of tramos) {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), p: [number, number, number, number][] = [[a[0], a[1], a[2], s], [b[0], b[1], b[2], s + l], [b[0], yb, b[2], s + l], [a[0], ya, a[2], s]];
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0], p[i][1], p[i][2]); uv.push(p[i][3] / 0.66, p[i][1] / 0.66); }
    s += l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
/** Pared con un arco abierto entre x0 y x1, y ventanas. */
function conArco(L: number, B: number, T: number, x0: number, x1: number, ys: number, yc: number, huecos: Rect[]) {
  const s = new THREE.Shape(), x = (x0 + x1) / 2, r = (x1 - x0) / 2;
  s.moveTo(0, B).lineTo(x0, B).lineTo(x0, ys);
  for (let i = 1; i < N; i++) { const a = Math.PI * (1 - i / N); s.lineTo(x + Math.cos(a) * r, ys + Math.sin(a) * (yc - ys)); }
  s.lineTo(x1, ys);
  if (x1 < L) s.lineTo(x1, B).lineTo(L, B);
  s.lineTo(L, T).lineTo(0, T).lineTo(0, B);
  for (const [a, b, c, d] of huecos) s.holes.push(new THREE.Path().moveTo(a, c).lineTo(b, c).lineTo(b, d).lineTo(a, d).lineTo(a, c) as THREE.Path);
  return new THREE.ShapeGeometry(s);
}
function maceta(m: Piezas, x: number, y: number, z: number, i: number) {
  m.add(new THREE.CylinderGeometry(0.105, 0.075, 0.19, 8), '#a95a3c', [x, y + 0.095, z]);
  m.add(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 8), '#b7674a', [x, y + 0.19, z]);
  m.add(new THREE.IcosahedronGeometry(0.15, 0), i % 3 ? '#4f6b3a' : '#60773f', [x, y + 0.3, z], [i, i * 2, 0]);
  for (let k = 0; k < 3; k++) if (azar(i * 5 + k) > 0.3) m.add(new THREE.IcosahedronGeometry(0.04, 0), '#d3322e', [x + (azar(i + k * 9) - 0.5) * 0.26, y + 0.34 + azar(i + k * 4) * 0.13, z + 0.08]);
}
const cable = (m: Piezas, pts: V[], r = 0.018) => pts.slice(1).forEach((p, i) => m.rod('#dcdad3', pts[i], p, r, 4));

// ---------- el estanco
const estanco: Fachada = {
  at: [57.375, 2.925], tono: CAL,
  bombillas: [[56.17, 3.24]],
  // La casa, partida en dos por el túnel.
  paso: [[63.15, 9.75, 58.15, 9, ...BOCA_N, ...SALIDA_N], [66.85, -9.75, ...SALIDA_S, ...S, 55.4, 2.4, 59.4, -13.75, 62.95, -12.85, 62.45, -10.65]],
  night(k) { luminoso().emissiveIntensity = k * 0.8; farol().emissiveIntensity = k * 1.8; },
  build(w) {
    const { L, B, T, group, put, luz } = marco(w, 1.1);
    const muro = merge(), mate = merge(), brillo = merge(), r = recortes(), r2 = recortes();
    const PU: Rect = [0.62, 1.55, 0.04, 2.02], BA: Rect = [0.9, 1.86, 3.14, 5], VE: Rect = [2.19, 2.83, 1.87, 2.45], Z = 0.97;
    pared(muro, CAL, L, B, T, [PU, BA, VE]);

    // La pared acaba en cuesta, y detrás sube el tejadillo.
    const sube = 0.42, fondo = 8.5, tri = (color: string, ...v: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); muro.add(g, color); };
    tri(CAL, 0, T, 0, L, T, 0, L, T + sube, 0);
    tri('#b4835c', 0, T + 0.01, 0, L, T + sube, 0, L, T + sube, -fondo, 0, T + 0.01, 0, L, T + sube, -fondo, 0, T + 0.01, -fondo);
    tri(CAL, L, T, 0, L, T, -fondo, L, T + sube, -fondo, L, T, 0, L, T + sube, -fondo, L, T + sube, 0);
    tri(CAL, L, T, -fondo, 0, T, -fondo, L, T + sube, -fondo);
    for (let i = 0; i < 14; i++) { const q = ((i + 0.5) / 14) * L; mate.box(['#a5745a', '#97705c', '#8d6a55'][i % 3], [L / 14 - 0.015, 0.05, 0.16], [q, T + 0.03 + (q / L) * sube, 0], [0, 0, Math.atan2(sube, L)]); }

    // Puerta: caja de la persiana, cortina de tiras y su peldaño.
    for (const [h, F] of [[PU, 0.26], [VE, 0.14]] as const) {
      const [x0, x1, y0, y1] = h, x = (x0 + x1) / 2, y = (y0 + y1) / 2;
      for (const [q, s] of [[x0, 1], [x1, -1]]) mate.quad('#dedcd6', F, y1 - y0, [q, y, -F / 2], [0, (s * Math.PI) / 2, 0]);
      mate.quad('#cfcdc6', x1 - x0, F, [x, y1, -F / 2], [Math.PI / 2, 0, 0]);
      mate.quad(h === PU ? BARRO : '#dedcd6', x1 - x0, F, [x, y0, -F / 2], [-Math.PI / 2, 0, 0]);
    }
    mate.box('#e2ded2', [0.95, 0.14, 0.05], [1.085, 2.09, 0.025]);
    mate.box('#c9c5b8', [0.95, 0.015, 0.055], [1.085, 2.03, 0.026]);
    r.add(CORTINA, 0.93, 1.98, [1.085, 1.03, -0.05]);
    mate.box(BARRO, [0.97, 0.12, 0.1], [1.085, -0.02, 0.03]);

    // Ventana baja con reja.
    brillo.quad('#3a4148', 0.64, 0.58, [2.51, 2.16, -0.13]);
    mate.box('#d8d3c4', [0.6, 0.05, 0.03], [2.51, 2.0, -0.11]);
    reja(brillo, VE, 0.03);

    // Balcón con sus geranios, persiana enrollable y toldo recogido.
    hueco(mate, brillo, BA, '#eceae5', '#54382e', 1);
    for (let y = BA[2] + 0.06; y < BA[3]; y += 0.075) mate.box('#3f2a23', [0.94, 0.012, 0.01], [1.38, y, -0.087]);
    mate.rod('#4b322a', [BA[0] + 0.02, 4.55, -0.02], [BA[1] - 0.02, 4.55, -0.02], 0.075, 8);
    mate.box('#4b322a', [0.92, 0.38, 0.02], [1.38, 4.78, -0.03]);
    const b0 = 0.55, b1 = 2.25, F = 0.55, y = 3.14, al = 0.98;
    mate.box('#efede7', [b1 - b0, 0.19, F], [(b0 + b1) / 2, y - 0.1, F / 2]);
    mate.box('#a3674b', [b1 - b0 + 0.02, 0.02, F + 0.02], [(b0 + b1) / 2, y, F / 2]);
    const f = F - 0.05, barra = (p: V, q: V) => brillo.box(HIERRO, [Math.max(0.026, Math.abs(p[0] - q[0])), 0.03, Math.max(0.026, Math.abs(p[2] - q[2]))], [(p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2]);
    for (const h of [y + 0.06, y + 0.8, y + al]) { barra([b0 + 0.05, h, f], [b1 - 0.05, h, f]); for (const q of [b0 + 0.05, b1 - 0.05]) barra([q, h, 0], [q, h, f]); }
    for (let i = 0; i <= 13; i++) brillo.box(HIERRO, [0.014, al, 0.014], [b0 + 0.05 + ((b1 - b0 - 0.1) * i) / 13, y + al / 2, f]);
    for (const q of [b0 + 0.05, b1 - 0.05]) for (const z of [0.12, 0.25, 0.38]) brillo.box(HIERRO, [0.014, al, 0.014], [q, y + al / 2, z]);
    for (let i = 0; i < 5; i++) maceta(mate, 0.72 + i * 0.33, y, 0.36, i + 1);
    for (let i = 0; i < 4; i++) maceta(mate, 0.94 + i * 0.32 + (i > 1 ? 0.04 : 0), y + 0.6, f + 0.1, i + 7);
    mate.box('#f3f2ee', [1.66, 0.1, 0.14], [1.4, 5.3, 0.08]);
    for (const q of [0.6, 2.2]) { mate.rod('#eceae5', [q, 5.26, 0.1], [q, 4.25, 0.05], 0.014, 4); mate.box('#eceae5', [0.05, 0.08, 0.06], [q, 4.22, 0.03]); }

    // Rótulo y carteles.
    mate.box('#dad7cd', [1.5, 0.5, 0.17], [1.31, 2.68, 0.09]);
    r2.add(ROTULO, 1.48, 0.49, [1.31, 2.68, 0.178]);
    luz(1.31, 2.55, 0.7, '#ffd9b0', 0.6);
    r.add(LOTERIA, 0.31, 0.62, [0.3, 1.56, 0.02]); r.add(AVISO, 0.3, 0.33, [1.9, 2.22, 0.02]); r.add(HORARIO, 0.31, 0.21, [1.9, 1.53, 0.02]);

    // Farol, aire acondicionado, cajas y cables.
    farolPared(brillo, put, 3.05, 4.1, 0.62);
    aparato(mate, brillo, 3.55, 2.93, 0.86);
    for (const [x, q, a, h, d] of [[3.46, 3.78, 0.29, 0.58, 0.16], [2.87, 2.68, 0.21, 0.37, 0.12], [2.87, 3.62, 0.09, 0.16, 0.06], [2.77, 1.58, 0.2, 0.56, 0.1]]) mate.box('#e4e2db', [a, h, d], [x, q, d / 2]);
    brillo.box('#7f8a88', [0.13, 0.15, 0.01], [2.77, 1.72, 0.105]);
    for (const k of [0, 0.045, 0.09]) cable(mate, [[-0.02, 2.62 + k, 0.03], [0.25, 2.8 + k, 0.03], [0.56, 2.78 + k, 0.04]]);
    for (const k of [0, 0.05, 0.1]) cable(mate, [[2.06, 2.74 + k, 0.03], [2.5, 2.74 + k, 0.03], [2.66 + k * 0.5, 2.95, 0.03], [2.68 + k * 0.5, 3.3, 0.03], [2.85, 3.42 - k, 0.03], [L, 3.36 - k, 0.03]]);
    cable(mate, [[2.87, 2.5, 0.03], [2.82, 2.35, 0.03], [2.82, 1.86, 0.03]]); cable(mate, [[3.2, 2.7, 0.03], [3, 2.6, 0.03], [2.96, 2.5, 0.03]]);

    // Zócalo de barro.
    const pano = (x0: number, x1: number): [V, V, number, number] => [[x0, B, 0.015], [x1, B, 0.015], Z, Z];
    put(zocalo([pano(0, PU[0]), pano(PU[1], L)]), baldosa());
    for (const [x0, x1] of [[0, PU[0]], [PU[1], L]]) mate.box(BARRO, [x1 - x0, 0.035, 0.03], [(x0 + x1) / 2, Z + 0.01, 0.015]);
    put(muro.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    put(r.done(), carteles()); put(r2.done(), luminoso(), false);
    cerrar(put, mate, brillo);
    return group;
  },
};

// ---------- la pared del túnel, y el túnel
const tunel: Fachada = {
  at: [58.75, 6.225], tono: CAL,
  build(w) {
    const { L, B, T, group, put, loc } = marco(w, 4.6);
    const mate = merge(), brillo = merge(), Z = 0.97, x0 = loc(...BOCA_N).x;
    const VE: Rect = [1.15, 1.95, 3, 4.9], MI: Rect = [1.62, 1.8, 2.05, 2.36];
    put(conArco(L, B, T, x0, L, ARRANQUE, CLAVE, [VE, MI]), new THREE.MeshLambertMaterial({ color: CAL }));
    hueco(mate, brillo, VE, '#e4e2dc', '#5b4438', 0.95);
    reja(brillo, VE, 0.03);
    hueco(mate, brillo, MI, '#d6d3cb', '#26211e', 1);
    put(zocalo([[[0, B, 0.015], [x0, B, 0.015], Z, Z]]), baldosa());
    mate.box(BARRO, [x0, 0.035, 0.03], [x0 / 2, Z + 0.01, 0.015]);
    tejas(mate, 0, L - 0.1, T, 0.26);
    const canal = '#8d9496';
    brillo.rod(canal, [3.35, T - 0.12, 0.3], [L - 0.25, T - 0.16, 0.3], 0.06, 7);
    brillo.rod(canal, [3.4, T - 0.14, 0.3], [3.4, T - 0.42, 0.42], 0.05, 7);
    for (const k of [0, 0.04, 0.08]) cable(mate, [[0, 2.3 + k, 0.02], [0.1, 2.62 + k, 0.03], [1.6, 2.72 + k * 0.6, 0.03], [3.2, 2.7 + k, 0.03], [L, 2.62 + k, 0.03]]);

    // Bóveda, paredes y suelo.
    const y0 = group.position.y, alto = (e: number, n: number) => w.height(e, n) - y0, en = ([e, n]: P, y: number): V => { const q = loc(e, n); return [q.x, y, q.z]; };
    const lados = [[[...S] as P, SALIDA_S], [BOCA_N, SALIDA_N]], cal: number[] = [], piso: number[] = [], puv: number[] = [];
    const cara = (a: V, b: V, c: V, d: V) => cal.push(...a, ...b, ...c, ...a, ...c, ...d);
    const mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (let i = 0; i < N; i++) {
      const [q0, q1] = [i, i + 1].map((j) => ({ k: (1 - Math.cos((Math.PI * j) / N)) / 2, y: ARRANQUE + Math.sin((Math.PI * j) / N) * (CLAVE - ARRANQUE) }));
      const f = (q: typeof q0, s: number) => en(mix(lados[0][s], lados[1][s], q.k), q.y);
      cara(f(q0, 0), f(q0, 1), f(q1, 1), f(q1, 0));
    }
    const zoc: [V, V, number, number][] = [];
    lados.forEach(([a, b], i) => {
      const [p, q] = [[en(a, B), en(b, B), en(b, ARRANQUE), en(a, ARRANQUE)], i ? -1 : 1];
      if (q > 0) cara(p[1], p[0], p[3], p[2]); else cara(p[0], p[1], p[2], p[3]);
      // El zócalo baja con el suelo, algo despegado de la pared.
      const m = i ? -0.015 : 0.015, sep = ([e, n]: P): P => [e + NORTE[0] * m, n + NORTE[1] * m];
      for (let k = 0; k < 4; k++) {
        const s0 = mix(a, b, k / 4), s1 = mix(a, b, (k + 1) / 4), d = Math.min(0.99, (k + 1) / 4), h0 = alto(...mix(mix(lados[0][0], lados[0][1], Math.max(0.03, k / 4)), mix(lados[1][0], lados[1][1], Math.max(0.03, k / 4)), 0.5)) + 0.76, h1 = alto(...mix(mix(lados[0][0], lados[0][1], d), mix(lados[1][0], lados[1][1], d), 0.5)) + 0.76;
        const [u0, u1] = [en(sep(s0), B), en(sep(s1), B)];
        zoc.push(i ? [u0, u1, h0, h1] : [u1, u0, h1, h0]);
        mate.rod(BARRO, [u0[0], h0, u0[2]], [u1[0], h1, u1[2]], 0.02, 4);
      }
    });
    put(zocalo(zoc), baldosa());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(cal, 3));
    g.computeVertexNormals();
    put(g, new THREE.MeshLambertMaterial({ color: '#efece5', side: THREE.DoubleSide }));
    const M = 10, fila = (k: number) => lados.map(([a, b]) => { const [e, n] = mix(a, b, k), c = mix(mix(lados[0][0], lados[0][1], Math.min(0.99, Math.max(0.03, k))), mix(lados[1][0], lados[1][1], Math.min(0.99, Math.max(0.03, k))), 0.5); return { p: en([e, n], Math.max(alto(...c), w.height(e, n) - y0 < alto(...c) + 0.2 ? w.height(e, n) - y0 + 0.012 : -99)), e, n }; });
    for (let i = 0; i < M; i++) {
      const [a, b] = fila(i / M - (i ? 0 : 0.02)), [d, c] = fila((i + 1) / M + (i === M - 1 ? 0.01 : 0));
      for (const q of [a, d, c, a, c, b]) { piso.push(...q.p); puv.push((q.e * u[0] + q.n * u[1]) / 0.9, (q.n * u[0] - q.e * u[1]) / 0.9); }
    }
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(piso, 3));
    s.setAttribute('uv', new THREE.Float32BufferAttribute(puv, 2));
    s.computeVertexNormals();
    put(s, adoquin(), false);
    const caja = en(punto(0.7, 0.95), CLAVE - 0.07); // la caja blanca del techo
    mate.box('#e9e8e3', [0.42, 0.1, 0.2], caja);
    cerrar(put, mate, brillo);
    return group;
  },
};

// ---------- la misma casa, por la plaza
const plaza: Fachada = {
  at: [65, 0], tono: CAL,
  build(w) {
    const { L, B, T, group, put, loc, suelo } = marco(w, 5.2);
    const mate = merge(), brillo = merge(), a = loc(...SALIDA_S).x, b = loc(...SALIDA_N).x;
    const calle = w.height(...punto(0.4, 1)) - group.position.y, ejes = [1.7, 5.2, 8.6, 12, 18.4];
    const altas = ejes.map((x): Rect => [x - 0.5, x + 0.5, 4, 5.3]), bajas = [ejes[0], ejes[2], ejes[3]].map((x): Rect => [x - 0.5, x + 0.5, 1.05, 2.4]), PU: Rect = [4.68, 5.72, 0.02, 2.2];
    put(conArco(L, B, T, a, b, calle + ARRANQUE, calle + CLAVE, [...altas.filter((v) => v[3] < T - 0.2), ...bajas, PU]), new THREE.MeshLambertMaterial({ color: CAL }));
    for (const v of altas) if (v[3] < T - 0.2) { hueco(mate, brillo, v, '#e4e2dc', '#6b5040', 0.35); mate.box('#dcd9d0', [1.2, 0.05, 0.14], [(v[0] + v[1]) / 2, v[2] - 0.02, 0.05]); }
    for (const v of bajas) { hueco(mate, brillo, v, '#e4e2dc', '#6b5040', 0.35); reja(brillo, v, 0.07); }
    hueco(mate, brillo, PU, '#dcd9d0', '#4f3527', 1);
    put(placa([5.95, 6.17, 1.75, 1.92], 0.012), numero('1'), false);
    // Zócalo gris que acompaña el suelo.
    const cortes = [0, PU[0], PU[1], 8, 10, 12, 13.4, a, b, 18.2, L];
    for (let i = 1; i < cortes.length; i++) {
      const [p, q] = [cortes[i - 1], cortes[i]], h = (x: number) => suelo(x, 0.5) + 0.8;
      if ((p >= PU[0] && q <= PU[1]) || (p >= a && q <= b)) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([p, B, 0.02, q, B, 0.02, q, h(q - 0.02), 0.02, p, B, 0.02, q, h(q - 0.02), 0.02, p, h(p + 0.02), 0.02], 3));
      g.computeVertexNormals();
      mate.add(g, '#8d857b');
    }
    tejas(mate, 0, L, T, 0.28);
    cerrar(put, mate, brillo);
    return group;
  },
};

// ---------- la cochera de al lado
const vieja = () => lienzo(512, 256, (c) => {
  c.fillStyle = '#cfc4b0'; c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 700; i++) { c.fillStyle = ['rgba(160,140,112,.12)', 'rgba(236,230,218,.16)', 'rgba(120,108,92,.1)'][i % 3]; c.beginPath(); c.ellipse(azar(i) * 512, azar(i + 300) * 256, 6 + azar(i + 600) * 34, 4 + azar(i + 900) * 16, azar(i + 50) * 3, 0, 7); c.fill(); }
  for (let i = 0; i < 40; i++) { const x = azar(i + 70) * 512, h = 40 + azar(i + 80) * 140, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(70,64,56,.4)'); g.addColorStop(1, 'rgba(70,64,56,0)'); c.fillStyle = g; c.fillRect(x, 0, 4 + azar(i + 90) * 12, h); }
});
const cochera: Fachada = {
  at: [51.625, 1.425], pisos: 1, hastial: true, tono: '#e9e5db',
  build(w) {
    const { L, B, T, group, put, suelo } = marco(w, 2.2);
    const mate = merge(), brillo = merge(), muro = merge(), P: Rect = [0.75, 3.45, B, 2.6], R = 2.95;
    pared(muro, CAL, L, B, R, [P]);
    put(muro.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    put(placa([0, L, R, T], 0), new THREE.MeshLambertMaterial({ map: vieja() }));
    // Portón de chapa marrón, metido.
    const pie = suelo(2.1, 0.2), F = 0.22;
    for (const [q, s] of [[P[0], 1], [P[1], -1]]) mate.quad('#e0ddd5', F, P[3] - B, [q, (P[3] + B) / 2, -F / 2], [0, (s * Math.PI) / 2, 0]);
    mate.quad('#d5d2ca', 2.7, F, [2.1, P[3], -F / 2], [Math.PI / 2, 0, 0]);
    mate.box('#ebe9e3', [2.94, 0.16, 0.06], [2.1, P[3] + 0.08, 0.03]);
    brillo.box('#875645', [2.7, P[3] - B, 0.04], [2.1, (P[3] + B) / 2, -F + 0.02]);
    for (let x = 0.9; x < 3.4; x += 0.15) brillo.box('#74483a', [0.02, P[3] - pie, 0.02], [x, (P[3] + pie) / 2, -F + 0.05]);
    brillo.box('#54332a', [0.03, P[3] - pie, 0.03], [2.1, (P[3] + pie) / 2, -F + 0.05]);
    for (const k of [0, 0.06, 0.12]) mate.rod('#8c857a', [0, 3.3 + k, 0.03], [L, 3.5 + k, 0.03], 0.016, 4);
    cerrar(put, mate, brillo);
    return group;
  },
};

export const ESTANCO: Fachada[] = [estanco, tunel, plaza, cochera];
