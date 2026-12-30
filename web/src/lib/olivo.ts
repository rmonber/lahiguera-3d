/** Costado de la casa alta que da a la plaza (Plaza del 1 de Mayo, 4) y el toldo del bar El Olivo, que está encima de La Cueva,
 *  con las capturas que pasó el mantenedor (octubre de 2026). En ellas solo se ve el extremo de la calle: hacia el norte se
 *  repite lo mismo, y la planta baja, bajo el toldo, es supuesta salvo el ladrillo.
 *  El toldo, según el mantenedor: en verano no está y en invierno se baja hasta abajo, como una carpa (en las capturas está a
 *  medias). Los meses y el hueco de paso son supuestos. */
import * as THREE from 'three';
import { azar, cerrar, enMetros, hueco, lienzo, marco, pared, type Rect } from './fachada';
import { merge, type V } from './geo';
import { ladrillo, tejas } from './cueva';
import type { Fachada } from './locales';
import { aparato } from './panaderia';

const MES = new Date().getMonth() + 1, CARPA = MES >= 10 || MES <= 4;
const CAL = '#f8f7f4', LONA = '#c4c4bd';
type P = [e: number, n: number];
// La línea de los postes de la pérgola (plaza.ts), algo por fuera, y la de la casa.
const FUERA: [P, P] = [[94.12, -15.3], [97.02, -32.68]], CASA: [P, P] = [[98.55, -15.3], [101.62, -32.68]];
const mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/** Tramos de cortina al lado de la plaza; entre 0,42 y 0,5 queda el paso. */
const TRAMOS: [number, number][] = [[0.01, 0.206], [0.206, 0.42], [0.5, 0.598], [0.598, 0.794], [0.794, 1]];
const tira = (a: P, b: P, g = 0.05) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / L) * g, y = ((b[0] - a[0]) / L) * g;
  return [a[0] + x, a[1] + y, b[0] + x, b[1] + y, b[0] - x, b[1] - y, a[0] - x, a[1] - y];
};

/** Cortina con ventana de plástico: `lado` 0, la de la plaza (gris abajo); 1, las de los extremos (bandas claras). */
const cortina = (lado: number) => new THREE.MeshLambertMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, map: lienzo(512, 512, (c) => {
  c.clearRect(0, 0, 512, 512);
  c.fillStyle = 'rgba(176,190,200,.36)'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(azar(i + lado * 30) * 512, 0, 3 + azar(i + 50) * 12, 512); }
  c.fillStyle = lado ? '#d3d2cb' : '#a3a7a8';
  if (lado) for (const x of [0, 442]) c.fillRect(x, 0, 70, 512); else c.fillRect(0, 296, 512, 216);
  c.fillStyle = 'rgba(90,92,92,.12)'; for (let i = 0; i < 9; i++) c.fillRect(azar(i + 80) * 512, lado ? 0 : 296, 6, 512);
  c.fillStyle = '#f0efeb'; if (!lado) c.fillRect(0, 286, 512, 14);
  c.fillRect(0, 494, 512, 18);
}) });

const costado: Fachada = {
  at: [99.7, -21.48], tono: CAL,
  obstaculos: CARPA ? [...TRAMOS.map(([a, b]) => tira(mix(...FUERA, a), mix(...FUERA, b))), tira(FUERA[0], CASA[0]), tira(FUERA[1], CASA[1])] : [],
  build(w) {
    const { L, B, T, group, put, loc, suelo } = marco(w, 14);
    const mate = merge(), brillo = merge(), rojo = merge(), muro = merge();
    // Las alturas de esta casa se cuentan desde la acera de La Cueva, como en cueva.ts.
    const h = (v: number) => v + w.height(103.98, -33.1) - group.position.y, Z = 0.9, BAJO = h(5.2), MEDIO = h(8.1), ESQ = 1.3;

    // Planta baja de ladrillo, con la puerta del nº 4 y un cuadro de azulejo.
    pared(rojo, '#ffffff', L, B, BAJO, []);
    const pie = suelo(12.7, 0.3);
    mate.box('#d9cbb0', [1.3, 2.45, 0.05], [12.7, pie + 1.22, 0.025]);
    brillo.box('#5b3a24', [1.05, 2.25, 0.05], [12.7, pie + 1.13, 0.045]);
    brillo.box('#2d1d12', [0.02, 2.2, 0.01], [12.7, pie + 1.12, 0.075]);
    mate.box('#6e5236', [1.05, 1.35, 0.03], [L - 3.6, pie + 1.95, 0.02]);
    mate.box('#4f6a55', [0.9, 1.2, 0.01], [L - 3.6, pie + 1.95, 0.04]);
    for (const [x, y, r, k] of [[0, 0.1, 0.24, '#c9a869'], [0, -0.25, 0.3, '#7f6a49'], [-0.2, 0.3, 0.12, '#8fa3b0']] as const) mate.add(new THREE.CircleGeometry(r, 14), k, [L - 3.6 + x, pie + 1.95 + y, 0.047]);

    // Cuerpo volado: franjas de ladrillo con ventanas y huecos hondos con su repisa de teja.
    const d = (v: number) => L - v, franjas = [3.1, 9.7, 16.3, 21.9], nichos = [6.4, 13, 19.3], pisos = [5.45, 8.35];
    const ventanas = franjas.flatMap((q) => pisos.map((p): Rect => [d(q) - 0.62, d(q) + 0.62, h(p + 0.55), h(p + 2.15)]));
    const hondos = nichos.flatMap((q) => pisos.map((p): Rect => [d(q) - 0.9, d(q) + 0.9, h(p + 0.05), h(p + 2.35)]));
    pared(muro, CAL, L - ESQ, BAJO, T, [...ventanas, ...hondos]);
    muro.quad(CAL, ESQ, MEDIO - BAJO, [L - ESQ / 2, (MEDIO + BAJO) / 2, 0]);
    for (const v of ventanas) hueco(muro, brillo, v, '#b0765a', '#cdbf9f', 1);
    for (const q of franjas) {
      const [x0, x1] = [d(q) - 0.85, d(q) + 0.85];
      for (const [a, b, y0, y1] of [[x0, d(q) - 0.62, BAJO + 0.15, T - 0.2], [d(q) + 0.62, x1, BAJO + 0.15, T - 0.2], ...[[BAJO + 0.15, h(6)], [h(7.6), h(8.9)], [h(10.5), T - 0.2]].map(([y0, y1]) => [d(q) - 0.62, d(q) + 0.62, y0, y1])])
        rojo.box('#ffffff', [b - a, y1 - y0, 0.03], [(a + b) / 2, (y0 + y1) / 2, Z + 0.015]);
    }
    for (const [x0, x1, y0, y1] of hondos) {
      const x = (x0 + x1) / 2, F = 0.8, y = (y0 + y1) / 2;
      for (const [q, s] of [[x0, 1], [x1, -1]]) muro.quad('#efede8', F, y1 - y0, [q, y, -F / 2], [0, (s * Math.PI) / 2, 0]);
      muro.quad('#efede8', x1 - x0, y1 - y0, [x, y, -F]);
      muro.quad('#e4e1da', x1 - x0, F, [x, y1, -F / 2], [Math.PI / 2, 0, 0]);
      mate.box('#d2bb92', [0.6, 0.85, 0.02], [x1 - 0.36, y + 0.15, Z - F + 0.02]);
      brillo.box('#59615f', [0.46, 0.7, 0.02], [x1 - 0.32, y + 0.11, Z - F + 0.035]);
      mate.box('#b9674a', [x1 - x0, 0.1, 0.06], [x, y0 - 0.05, Z + 0.03]);
      for (let i = 0; i < 9; i++) mate.rod(['#8d6a55', '#a5745a', '#97705c'][i % 3], [x0 + 0.1 + i * 0.2, y0 + 0.42, Z - F + 0.02], [x0 + 0.1 + i * 0.2, y0 + 0.06, Z + 0.09], 0.075, 6);
      mate.quad('#8a6450', x1 - x0, 0.9, [x, y0 + 0.2, Z - F / 2], [-1.15, 0, 0]);
    }
    // Costados y suelo del vuelo, y la azotea de la esquina con su máquina de aire.
    put(muro.done().translate(0, 0, Z), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mate.quad(CAL, Z, MEDIO - BAJO, [L, (MEDIO + BAJO) / 2, Z / 2], [0, Math.PI / 2, 0]);
    mate.quad(CAL, Z, T - MEDIO, [L - ESQ, (T + MEDIO) / 2, Z / 2], [0, Math.PI / 2, 0]);
    mate.quad(CAL, ESQ, T - MEDIO, [L - ESQ / 2, (T + MEDIO) / 2, 0]);
    mate.quad(CAL, Z, T - BAJO, [0, (T + BAJO) / 2, Z / 2], [0, -Math.PI / 2, 0]);
    mate.quad('#e6e3dc', L, Z, [L / 2, BAJO, Z / 2], [Math.PI / 2, 0, 0]);
    mate.quad('#a9745c', ESQ, Z, [L - ESQ / 2, MEDIO, Z / 2], [-Math.PI / 2, 0, 0]);
    aparato(mate, brillo, L - 0.7, MEDIO + 0.5, 0.95);
    const alero = merge(), corto = merge();
    tejas(alero, 0, L - ESQ, T, 0.32); tejas(corto, L - ESQ, L, MEDIO, 0.3);
    alero.box('#a5745a', [L - ESQ, 0.07, Z + 0.1], [(L - ESQ) / 2, T + 0.02, -Z / 2]);
    put(alero.done().translate(0, 0, Z), new THREE.MeshLambertMaterial({ vertexColors: true }));
    put(corto.done().translate(0, 0, Z), new THREE.MeshLambertMaterial({ vertexColors: true }));
    // La vuelta de esas tejas hacia la calle.
    for (let i = 0; i < 4; i++) mate.rod(['#8d6a55', '#a5745a'][i % 2], [L - 0.05, MEDIO + 0.03, 0.12 + i * 0.22], [L + 0.32, MEDIO - 0.04, 0.12 + i * 0.22], 0.075, 6);

    if (CARPA) {
      const p = ([e, n]: P, y: number): V => { const q = loc(e, n); return [q.x, y, q.z]; };
      const techo = h(5.08), piso = suelo(18, 2), lona: number[] = [], tri = (...q: V[]) => lona.push(...q.flat());
      const [FN, FS] = FUERA, [CN, CS] = CASA, a = p(FN, techo), b = p(FS, techo), c = p(CS, techo), e = p(CN, techo);
      tri(a, b, c, a, c, e);
      // Visera: cae hacia la calle a todo lo ancho, con faldón de ondas. En la plaza, solo el faldón.
      const sale = (q: P): P => [q[0] + 0.12, q[1] - 0.62], b1 = p(sale(FS), techo - 0.62), c1 = p(sale(CS), techo - 0.62);
      tri(b, b1, c1, b, c1, c, b, p(FS, techo - 0.62), b1, c, c1, p(CS, techo - 0.62));
      const ondas = (s: V, t: V) => {
        const n = Math.round(Math.hypot(t[0] - s[0], t[2] - s[2]) / 0.1), en = (i: number, y: number): V => [s[0] + ((t[0] - s[0]) * i) / n, s[1] - y, s[2] + ((t[2] - s[2]) * i) / n];
        const cae = (i: number) => 0.2 + Math.abs(Math.sin((i * Math.PI) / 3)) * 0.07;
        for (let i = 0; i < n; i++) tri(en(i, 0), en(i, cae(i)), en(i + 1, cae(i + 1)), en(i, 0), en(i + 1, cae(i + 1)), en(i + 1, 0));
      };
      ondas(b1, c1); ondas(a, b);
      const tela = new THREE.BufferGeometry();
      tela.setAttribute('position', new THREE.Float32BufferAttribute(lona, 3));
      tela.computeVertexNormals();
      put(tela, new THREE.MeshLambertMaterial({ color: LONA, side: THREE.DoubleSide }));

      // Cortinas bajadas hasta el suelo.
      const cuelga = (tramos: [P, P][], lado: number) => {
        const pos: number[] = [], uv: number[] = [];
        for (const [s, t] of tramos) {
          const n = Math.max(1, Math.round(Math.hypot(t[0] - s[0], t[1] - s[1]) / 3.4));
          for (let i = 0; i < n; i++) {
            const u = mix(s, t, i / n), v = mix(s, t, (i + 1) / n), q = [p(u, piso + 0.02), p(v, piso + 0.02), p(v, techo - 0.05), p(u, techo - 0.05)];
            for (const [k, x, y] of [[0, 0, 0], [1, 1, 0], [2, 1, 1], [0, 0, 0], [2, 1, 1], [3, 0, 1]]) { pos.push(...q[k]); uv.push(x, y); }
          }
          for (const m of [s, t]) { const q = p(m, 0); mate.box('#efeeea', [0.09, techo - piso, 0.09], [q[0], (techo + piso) / 2, q[2]]); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.computeVertexNormals();
        put(g, cortina(lado), false);
      };
      cuelga(TRAMOS.map(([s, t]) => [mix(FN, FS, s), mix(FN, FS, t)]), 0);
      cuelga([[FN, CN], [FS, CS]], 1);
    }

    put(enMetros(rojo.done()), ladrillo());
    cerrar(put, mate, brillo);
    return group;
  },
};

export const OLIVO: Fachada[] = [costado];
