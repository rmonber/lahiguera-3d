/** Ramón y Cajal, 6 (en su portal está la Panadería Los Niños), la casa rosa del 8 y la alta de la esquina de la plaza, con las
 *  capturas que pasó el mantenedor (octubre de 2026). De la alta solo se ve el frente, muy de lado: medidas y sitios a ojo.
 *  Medidas en coordenadas de cada pared (ver fachada.ts). La panadería no tiene cartel en las fotos y no se le pone.
 *  Supuesto: que el zaguán tenga luz por la noche. */
import * as THREE from 'three';
import { azar, baranda, cerrar, enMetros, HIERRO, hueco, lienzo, marco, material, pared, reja, unico, type Piezas, type Rect } from './fachada';
import { merge, type V } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

const CAL = '#fbfbf9', HUECO = '#75503e', PERSIANA = '#dfb083', FORJA = '#83888a', PUERTA = '#9b5a2f', ROSA = '#c4686a';

// ---------- texturas: una sola imagen para la forja calada, la cancela, el azulejo, la cortina, la señal y los números
type Trozo = [x: number, y: number, w: number, h: number];
const CENEFA: Trozo = [0, 0, 256, 128], MENSULA: Trozo = [256, 0, 256, 256], CELOSIA: Trozo = [0, 128, 128, 128], SEIS: Trozo = [128, 128, 64, 64],
  OCHO: Trozo = [192, 128, 64, 64], AZULEJO: Trozo = [0, 256, 256, 256], CORTINA: Trozo = [256, 256, 256, 512], SENAL: Trozo = [0, 512, 256, 256], CANCELA: Trozo = [512, 0, 512, 1024];
const calado = unico(() => {
  const map = lienzo(1024, 1024, (c) => {
    const en = ([x, y, w, h]: Trozo, f: () => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(); c.restore(); };
    const aro = (x: number, y: number, r: number, a = 0, b = Math.PI * 2) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
    en(CENEFA, () => {
      c.strokeStyle = FORJA; c.fillStyle = FORJA; c.lineWidth = 9;
      c.fillRect(0, 34, 256, 9); c.fillRect(0, 117, 256, 11);
      for (let x = 0; x < 256; x += 64) {
        aro(x + 32, 80, 24); aro(x, 80, 18); aro(x + 64, 80, 18); c.fillRect(x + 28, 6, 8, 110);
        c.beginPath(); c.moveTo(x + 32, 0); c.lineTo(x + 46, 20); c.lineTo(x + 32, 34); c.lineTo(x + 18, 20); c.fill();
      }
    });
    // Ménsula: pegada a la pared por la izquierda y al balcón por arriba.
    en(MENSULA, () => {
      c.strokeStyle = FORJA; c.fillStyle = FORJA; c.lineWidth = 20;
      c.fillRect(0, 0, 256, 22); c.fillRect(0, 0, 22, 256);
      c.beginPath(); c.moveTo(12, 240); c.quadraticCurveTo(60, 70, 240, 22); c.stroke();
      c.lineWidth = 15; aro(66, 74, 34); aro(150, 48, 20); aro(38, 160, 18); aro(214, 60, 22, -1, 3.6); aro(56, 216, 22, -2.6, 2);
    });
    en(CELOSIA, () => {
      c.strokeStyle = '#6d4a3a'; c.lineWidth = 7;
      for (let k = -128; k < 256; k += 21.33) for (const s of [1, -1]) { c.beginPath(); c.moveTo(k, s > 0 ? 0 : 128); c.lineTo(k + 128, s > 0 ? 128 : 0); c.stroke(); }
    });
    c.textAlign = 'center'; c.textBaseline = 'middle';
    en(SEIS, () => { c.fillStyle = '#2c3a63'; c.font = '700 66px system-ui, sans-serif'; c.fillText('6', 32, 36); });
    en(OCHO, () => { c.fillStyle = '#f7f6f2'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#27407c'; c.font = '700 50px system-ui, sans-serif'; c.fillText('8', 32, 35); });
    en(AZULEJO, () => {
      c.fillStyle = '#c9ab86'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 16; i++) {
        const x = (i % 4) * 64 + 32, y = Math.floor(i / 4) * 64 + 32;
        c.fillStyle = '#e2d3b4'; c.fillRect(x - 30, y - 30, 60, 60);
        c.strokeStyle = '#8a4630'; c.lineWidth = 6; aro(x, y, 21);
        c.fillStyle = '#35568a'; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 14, y); c.lineTo(x, y + 14); c.lineTo(x - 14, y); c.fill();
        c.fillStyle = '#b07a35'; for (const [q, w] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) { c.beginPath(); c.arc(x + q, y + w, 8, 0, 7); c.fill(); }
      }
    });
    en(CORTINA, () => {
      for (let x = 0; x < 256; x++) { const v = 226 + Math.sin(x / 5.2) * 14 + Math.sin(x / 13) * 9; c.fillStyle = `rgb(${v},${v - 2},${v - 8})`; c.fillRect(x, 0, 1, 512); }
      c.fillStyle = '#8d8479';
      for (let i = 0; i < 70; i++) { const x = (i % 7) * 37 + (Math.floor(i / 7) % 2) * 18 + 6, y = Math.floor(i / 7) * 51 + 18; c.fillRect(x, y, 5, 13); c.fillRect(x + 8, y + 5, 4, 10); }
    });
    en(SENAL, () => {
      for (const [r, k] of [[126, '#eceae6'], [122, '#c9402f'], [96, '#2453a6']] as const) { c.fillStyle = k; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }
      c.save(); c.translate(128, 128); c.rotate(Math.PI / 4); c.fillStyle = '#c9402f'; c.fillRect(-100, -13, 200, 26); c.restore();
      c.fillStyle = '#f2f2ee'; c.font = '700 34px system-ui, sans-serif'; c.fillText('16-31', 96, 172);
    });
    // Cancela del fondo del zaguán: medio punto de volutas, barrotes y panel bajo.
    en(CANCELA, () => {
      c.beginPath(); c.moveTo(0, 1024); c.lineTo(0, 256); c.arc(256, 256, 256, Math.PI, 0); c.lineTo(512, 1024); c.fillStyle = '#15191b'; c.fill(); c.clip();
      const g = c.createLinearGradient(0, 0, 512, 1024);
      g.addColorStop(0, '#2a3336'); g.addColorStop(0.5, '#4a5450'); g.addColorStop(1, '#1b1f20');
      c.fillStyle = g; c.fillRect(20, 20, 472, 980);
      c.fillStyle = '#8b8f86'; c.fillRect(330, 330, 70, 130); // la luz del patio, al fondo
      c.strokeStyle = '#17120f'; c.lineWidth = 9;
      const rizos = (x0: number, x1: number, y0: number, y1: number, r: number) => {
        for (let y = y0 + r; y < y1; y += r * 2) for (let x = x0 + r; x < x1; x += r * 2) { aro(x, y, r - 4, 0.6, 6); aro(x + r * 0.25, y, r * 0.4); }
      };
      rizos(20, 500, 10, 250, 40); rizos(18, 74, 300, 1000, 28); rizos(438, 494, 300, 1000, 28); rizos(90, 430, 800, 980, 45);
      for (let x = 90; x <= 430; x += 34) { c.beginPath(); c.moveTo(x, 310); c.lineTo(x, 790); c.stroke(); }
      c.lineWidth = 16;
      for (const y of [262, 306, 560, 790, 990]) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
      for (const x of [82, 256, 432]) { c.beginPath(); c.moveTo(x, 300); c.lineTo(x, 1000); c.stroke(); }
      c.lineWidth = 34; c.beginPath(); c.moveTo(0, 1024); c.lineTo(0, 256); c.arc(256, 256, 256, Math.PI, 0); c.lineTo(512, 1024); c.stroke();
    });
  });
  return new THREE.MeshLambertMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide });
});
/** Junta los recortes de esa imagen en una geometría. */
function recortes() {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  return {
    add([x, y, w, h]: Trozo, ancho: number, alto: number, p: V, giro: V = [0, 0, 0]) {
      const g = new THREE.PlaneGeometry(ancho, alto).toNonIndexed(), t = g.getAttribute('uv');
      g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro))).translate(...p);
      for (let i = 0; i < t.count; i++) uv.push((x + 1 + t.getX(i) * (w - 2)) / 1024, 1 - (y + 1 + (1 - t.getY(i)) * (h - 2)) / 1024);
      pos.push(...g.getAttribute('position').array); nor.push(...g.getAttribute('normal').array);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}
type Recortes = ReturnType<typeof recortes>;

/** Granito granate y chino proyectado: el mismo grano, teñido por los vértices. */
const grano = unico(() => {
  const m = material(lienzo(256, 256, (c) => {
    c.fillStyle = '#dcdcdc'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const v = Math.floor(120 + azar(i + 500) * 135); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(azar(i) * 256, azar(i + 9000) * 256, 3, 3); }
  }));
  m.vertexColors = true;
  return m;
});
const lamas = unico(() => material(lienzo(8, 256, (c) => {
  c.fillStyle = PERSIANA; c.fillRect(0, 0, 8, 256);
  for (let y = 0; y < 256; y += 12.8) { c.fillStyle = '#bd9063'; c.fillRect(0, y, 8, 2.6); c.fillStyle = '#ecc398'; c.fillRect(0, y + 3, 8, 3); }
})));

// ---------- piezas
/** Hueco de dintel algo curvo; `y1` es lo más alto y `f` lo que baja en los lados. */
const arcado = <T extends THREE.Path>(p: T, [x0, x1, y0, y1]: Rect, f: number, d = 0) => {
  p.moveTo(x0 + d, y0 + d).lineTo(x1 - d, y0 + d).lineTo(x1 - d, y1 - f - d).quadraticCurveTo((x0 + x1) / 2, y1 + f - d, x0 + d, y1 - f - d).lineTo(x0 + d, y0 + d);
  return p;
};
/** Jambas y dintel pintados, metidos `F` metros. */
function jambas(m: Piezas, h: Rect, f: number, color: string, F: number) {
  const s = arcado(new THREE.Shape(), h, f);
  s.holes.push(arcado(new THREE.Path(), h, f, 0.045));
  m.add(new THREE.ExtrudeGeometry(s, { depth: F, bevelEnabled: false, curveSegments: 8 }), color, [0, 0, -F]);
}
/** Barrote de fundición torneado, de seis lados. */
function barrote(m: Piezas, x: number, y0: number, y1: number, z: number) {
  const h = y1 - y0, p = [[0.011, 0], [0.011, 0.24], [0.022, 0.27], [0.011, 0.3], [0.013, 0.62], [0.023, 0.65], [0.011, 0.68], [0.011, 1]];
  m.add(new THREE.LatheGeometry(p.map(([r, k]) => new THREE.Vector2(r, k * h)), 5), FORJA, [x, y0, z]);
}
/** Una fila de cenefa entre dos puntos, a la altura `y`. */
function cenefa(r: Recortes, a: [number, number], b: [number, number], y: number, alto: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / (alto * 2))), giro = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; r.add(CENEFA, L / n, alto, [a[0] + (b[0] - a[0]) * k, y + alto / 2, a[1] + (b[1] - a[1]) * k], [0, giro, 0]); }
}
/** Reja de fundición con cenefa abajo y puntas arriba. */
function forja(m: Piezas, r: Recortes, [x0, x1, y0, y1]: Rect, z: number, cinta: number) {
  const n = Math.round((x1 - x0) / 0.15);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    barrote(m, x, y0, y1, z);
    if (cinta > 0.15) m.box(FORJA, [0.07, 0.07, 0.014], [x, y1 - 0.02, z], [0, 0, Math.PI / 4]);
  }
  for (const y of y1 - y0 > 1.5 ? [y0 + 0.02, y0 + (y1 - y0) * 0.34, y0 + (y1 - y0) * 0.68] : [y0 + 0.02, y1 - 0.1]) m.box(FORJA, [x1 - x0, 0.024, 0.014], [(x0 + x1) / 2, y, z]);
  cenefa(r, [x0, z + 0.012], [x1, z + 0.012], y0, cinta);
}
function aparato(m: Piezas, b: Piezas, x: number, y: number, k = 1, tubo?: V) {
  m.box('#e9e9e5', [0.82 * k, 0.6 * k, 0.3], [x, y, 0.34]);
  b.add(new THREE.CircleGeometry(0.23 * k, 18), '#8f9695', [x - 0.12 * k, y, 0.493]);
  b.add(new THREE.RingGeometry(0.06 * k, 0.09 * k, 14), '#d5d8d6', [x - 0.12 * k, y, 0.497]);
  for (const s of [-0.28, 0.28]) m.box('#cfcdc4', [0.05, 0.05, 0.5], [x + s * k, y - 0.33 * k, 0.25]);
  if (tubo) m.box('#ecebe6', [0.07, tubo[1], 0.06], [tubo[0], y + tubo[2], 0.03]);
}
/** Canalón blanco con la fila de bocatejas debajo. */
function alero(m: Piezas, L: number, T: number, moldura: string, vuela = 0.3) {
  m.box(moldura, [L, 0.16, vuela * 0.55], [L / 2, T - 0.2, vuela * 0.275]);
  m.box('#f7f6f3', [L, 0.1, vuela], [L / 2, T - 0.07, vuela / 2]);
  for (let x = 0.1; x < L; x += 0.2) m.box('#e4e2dc', [0.1, 0.07, 0.05], [x, T - 0.145, vuela - 0.05]);
  m.rod('#f4f4f1', [0, T - 0.02, vuela + 0.04], [L, T - 0.02, vuela + 0.04], 0.075, 7);
}

// ---------- el 6
const noche: THREE.MeshLambertMaterial[] = [];
const casa6: Fachada = {
  at: [114.1, -29.58], tono: CAL,
  night(k) { for (const m of noche) m.emissiveIntensity = k * 1.3; },
  build(w) {
    const { L, B, T, group, put, luz, suelo } = marco(w, 3.55);
    const mate = merge(), dentro = merge(), brillo = merge(), metal = merge(), piedra = merge(), persiana = merge(), r = recortes(), ejes = [1.3, 3.55, 5.8];
    const P: Rect = [2.84, 4.26, B, 3.25], bajas = [ejes[0], ejes[2]].map((x): Rect => [x - 0.58, x + 0.58, 0.92, 3.22]);
    const medias = ejes.map((x): Rect => [x - 0.54, x + 0.54, 3.98, 6.4]), altas = ejes.map((x): Rect => [x - 0.42, x + 0.42, T - 1.5, T - 0.78]);
    const curva = (h: Rect) => (h === P ? 0.1 : h[3] > T - 1 ? 0.05 : 0.08);
    const muro = new THREE.Shape().moveTo(0, B).lineTo(L, B).lineTo(L, T).lineTo(0, T).closePath();
    for (const h of [P, ...bajas, ...medias, ...altas]) muro.holes.push(arcado(new THREE.Path(), h === P ? [P[0], P[1], B + 0.002, P[3]] : h, curva(h)));
    mate.add(new THREE.ShapeGeometry(muro, 8), CAL);

    // Zócalo de granito granate con su filo blanco.
    for (const [x0, x1] of [[0, P[0]], [P[1], L]]) {
      piedra.box('#e39a80', [x1 - x0, 0.88 - B, 0.03], [(x0 + x1) / 2, (0.88 + B) / 2, 0.015]);
      mate.box('#f1efea', [x1 - x0, 0.04, 0.05], [(x0 + x1) / 2, 0.9, 0.025]);
      for (let x = x0 + 1; x < x1 - 0.2; x += 1) mate.box('#7d4c3d', [0.008, 0.88 - B, 0.004], [x, (0.88 + B) / 2, 0.031]);
    }

    // Ventanas: hueco marrón, persiana y reja de fundición.
    for (const h of [...bajas, ...medias, ...altas]) {
      const F = 0.2, [x0, x1, y0, y1] = h, x = (x0 + x1) / 2, alta = altas.includes(h), abre = h === bajas[1] ? 0.42 : alta ? 0.5 : 0;
      jambas(mate, h, curva(h), alta ? '#e6e4de' : HUECO, F);
      persiana.quad('#ffffff', x1 - x0, y1 - y0 - abre, [x, (y1 + y0 + abre) / 2, -F + 0.05]);
      if (abre) {
        brillo.quad('#2a3431', x1 - x0, abre, [x, y0 + abre / 2, -F + 0.01]);
        for (const q of [x0 + 0.07, x, x1 - 0.07]) brillo.box('#a8673c', [0.09, abre, 0.03], [q, y0 + abre / 2, -F + 0.03]);
      }
    }
    for (const h of bajas) forja(metal, r, [h[0] + 0.06, h[1] - 0.06, h[2] + 0.02, h[3] - 0.12], -0.02, 0.2);
    for (const h of altas) forja(metal, r, [h[0] + 0.04, h[1] - 0.04, h[2] + 0.01, h[3] - 0.07], 0.01, 0.14);

    // Balcones de fundición con cenefa y tres ménsulas.
    for (const x of ejes) {
      const a = x - 0.86, b = x + 0.86, f = 0.5, y = 3.98, alto = 1;
      mate.box('#dcdad4', [b - a, 0.05, f], [x, y - 0.045, f / 2]);
      metal.box(FORJA, [b - a + 0.03, 0.05, f + 0.02], [x, y - 0.09, f / 2]);
      for (let i = 0; i <= 8; i++) barrote(metal, a + ((b - a) * i) / 8, y, y + alto, f);
      for (const q of [a, b]) for (const z of [0.05, 0.27]) barrote(metal, q, y, y + alto, z);
      metal.box(FORJA, [b - a + 0.04, 0.03, 0.045], [x, y + alto, f]);
      for (const q of [a, b]) metal.box(FORJA, [0.04, 0.03, f], [q, y + alto, f / 2]);
      cenefa(r, [a, f + 0.012], [b, f + 0.012], y, 0.21);
      for (const q of [a, b]) cenefa(r, [q, 0], [q, f], y, 0.21);
      for (const q of [a + 0.05, x, b - 0.05]) r.add(MENSULA, 0.4, 0.36, [q, y - 0.29, 0.2], [0, -Math.PI / 2, 0]);
    }

    // Zaguán: puerta abierta de par en par, suelo de barro, azulejo, pared amarilla y la cancela al fondo.
    const [p0, p1] = P, pm = 3.55, F = 1.9, techo = 3.2;
    // El umbral queda por encima del terreno, que por dentro sube.
    const S = Math.max(0.1, ...[p0, p1].flatMap((x) => [0, -F / 2, -F].map((z) => suelo(x, z) + 0.05))), alza = S + 1.32;
    jambas(mate, [p0, p1, B, P[3]], 0.1, HUECO, 0.22);
    piedra.box('#e39a80', [p1 - p0, S - 0.03 - B, 0.3], [pm, (S - 0.03 + B) / 2, -0.1]);
    dentro.quad('#c07a50', p1 - p0, F, [pm, S, -F / 2], [-Math.PI / 2, 0, 0]);
    for (const [x, z, a, l] of [[pm, -0.42, 1.2, 0.1], [pm, -F + 0.3, 1.2, 0.1], [p0 + 0.2, -F / 2, 0.1, F - 0.6], [p1 - 0.2, -F / 2, 0.1, F - 0.6]]) dentro.quad('#8c7a6b', a, l, [x, S + 0.004, z], [-Math.PI / 2, 0, 0]);
    dentro.quad('#efe2c4', p1 - p0, F, [pm, techo, -F / 2], [Math.PI / 2, 0, 0]);
    dentro.quad('#e2b465', p1 - p0, techo - S, [pm, (techo + S) / 2, -F]);
    for (const [x, s] of [[p0, 1], [p1, -1]]) {
      dentro.quad('#e2b465', F, techo - S, [x, (techo + S) / 2, -F / 2], [0, (s * Math.PI) / 2, 0]);
      for (let i = 0; i < 2; i++) for (const y of [S + 0.33, S + 0.99]) r.add(AZULEJO, 0.55, 0.66, [x + s * 0.006, y, -F + 0.28 + i * 0.55], [0, (s * Math.PI) / 2, 0]);
      mate.box('#8a4a32', [0.02, 0.05, 1.12], [x + s * 0.012, alza + 0.02, -F + 0.56]);
      // La hoja, plegada contra la pared, con sus bisagras y cuarterones.
      brillo.box(PUERTA, [0.06, 3.08 - S, 0.66], [x + s * 0.09, (3.08 + S) / 2, -0.5]);
      for (const y of [0.65, 1.55, 2.4]) brillo.box('#b06a3a', [0.012, 0.66, 0.44], [x + s * 0.125, y, -0.5]);
      for (const y of [0.45, 1.2, 1.95, 2.7]) brillo.box('#c9a75a', [0.04, 0.12, 0.012], [x + s * 0.09, y, -0.165]);
    }
    for (const x of [p0 + 0.06, p1 - 0.06]) for (const y of [S + 0.33, S + 0.99]) r.add(AZULEJO, 0.12, 0.66, [x, y, -F + 0.008]);
    r.add(CANCELA, 1.18, techo - S - 0.3, [pm, (techo + S - 0.3) / 2, -F + 0.02]);
    // Lámpara de forja, encendida de noche.
    brillo.rod('#33251b', [pm, techo, -1], [pm, 2.84, -1], 0.012);
    brillo.add(new THREE.TorusGeometry(0.17, 0.016, 5, 14), '#33251b', [pm, 2.78, -1], [Math.PI / 2, 0, 0]);
    const bombilla = merge();
    for (let i = 0; i < 4; i++) bombilla.add(new THREE.SphereGeometry(0.038, 7, 5), '#fff0cf', [pm + Math.cos(i * 1.57) * 0.17, 2.83, -1 + Math.sin(i * 1.57) * 0.17]);
    const luce = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffcf86', emissiveIntensity: 0 });
    noche.push(luce);
    put(bombilla.done(), luce, false);
    const zaguan = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6b4417', emissiveIntensity: 0 });
    noche.push(zaguan);
    put(dentro.done(), zaguan, false);
    luz(pm, 1.9, 0.6, '#ffc67a', 0.22);
    r.add(SEIS, 0.2, 0.2, [pm, 3.46, 0.008]);

    // Alero, cables, caja de la luz, bombilla suelta y la señal de la esquina.
    alero(mate, L, T, '#efeeea');
    for (const [y, z, k] of [[3.68, 0.03, '#d6d5d0'], [3.72, 0.05, '#c9c8c3'], [3.75, 0.035, '#e0dfda']] as const) mate.box(k, [L, 0.02, 0.02], [L / 2, y, z]);
    mate.box('#ecebe6', [0.3, 0.38, 0.13], [2.72, 3.48, 0.065]);
    mate.rod('#e4e3de', [4.34, 3.68, 0.03], [4.34, 3.24, 0.03], 0.008, 4);
    mate.add(new THREE.SphereGeometry(0.04, 7, 5), '#efeee6', [4.35, 3.1, 0.06]);
    brillo.box('#26282a', [0.08, 0.08, 0.06], [4.4, 3.22, 0.05]);
    mate.rod('#deddd8', [L - 0.12, 0.95, 0.03], [L - 0.12, T - 0.2, 0.03], 0.018, 5);
    metal.rod('#8f9496', [L - 0.2, 3.3, 0], [L - 0.2, 3.3, 0.62], 0.02);
    metal.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 20), '#9da2a4', [L - 0.2, 3.3, 0.5], [0, 0, Math.PI / 2]);
    r.add(SENAL, 0.6, 0.6, [L - 0.187, 3.3, 0.5], [0, Math.PI / 2, 0]);

    put(enMetros(piedra.done()), grano());
    put(enMetros(persiana.done()), lamas(), false);
    put(metal.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'metal'));
    put(r.done(), calado());
    cerrar(put, mate, brillo);
    return group;
  },
};

// ---------- el 8
/** Recerco de chino con copete curvo alrededor de un hueco con medio punto encima. */
function copete(C: new () => THREE.Shape, x: number, a: number, y0: number, y1: number, m: number) {
  const b = a + 0.2 + m, h = y1 + 0.16 + m, k = 0.36 + m;
  return new C().moveTo(x - b, y0).lineTo(x + b, y0).lineTo(x + b, h).lineTo(x + b - 0.12, h).quadraticCurveTo(x + k + 0.04, h + 0.02, x + k, h + 0.16)
    .quadraticCurveTo(x + k * 0.72, h + 0.42, x, h + 0.42).quadraticCurveTo(x - k * 0.72, h + 0.42, x - k, h + 0.16).quadraticCurveTo(x - k - 0.04, h + 0.02, x - b + 0.12, h).lineTo(x - b, h).closePath();
}
const casa8: Fachada = {
  at: [108.45, -31.2], tono: '#f7f6f2',
  build(w) {
    const { L, B, T, group, put } = marco(w, 3.5);
    const mate = merge(), brillo = merge(), piedra = merge(), persiana = merge(), r = recortes(), ejes = [1.12, 3.5], a = 0.53, CHINO = '#f3e4c8', BLANCO = '#f8f7f3';
    const V: Rect = [ejes[0] - a, ejes[0] + a, 0.5, 2.35], P: Rect = [ejes[1] - a, ejes[1] + a, B, 2.35], piso = 3.72;
    const medias = ejes.map((x): Rect => [x - a, x + a, piso, 5.75]), altas = ejes.map((x): Rect => [x - 0.36, x + 0.36, T - 1.12, T - 0.52]);
    pared(mate, BLANCO, L, B, T, [V, P, ...medias, ...altas]);

    for (const [i, h] of [V, P, ...medias].entries()) {
      const x = (h[0] + h[1]) / 2, y0 = h === P ? B : h === V ? 0.3 : piso;
      const hoja = (m: number, mas: number) => {
        const s = copete(THREE.Shape, x, a, y0, h[3], m);
        s.holes.push(new THREE.Path().moveTo(h[0], h[2]).lineTo(h[1], h[2]).lineTo(h[1], h[3]).lineTo(h[0], h[3]).closePath());
        return new THREE.ExtrudeGeometry(s, { depth: mas, bevelEnabled: false, curveSegments: 7 });
      };
      mate.add(hoja(0.045, 0.02), '#ffffff');
      piedra.add(hoja(0, 0.035), CHINO);
      // Marco rosa y medio punto.
      const F = 0.2, y = (h[2] + h[3]) / 2, alto = h[3] - h[2];
      for (const s of [-1, 1]) mate.box(ROSA, [0.07, alto, F + 0.05], [x + s * (a - 0.035), y, -F / 2 + 0.025]);
      mate.box(ROSA, [a * 2 + 0.06, 0.09, F + 0.07], [x, h[3] - 0.02, -F / 2 + 0.03]);
      mate.add(new THREE.ExtrudeGeometry(new THREE.Shape().absarc(x, h[3] + 0.02, 0.33, 0, Math.PI, false).closePath(), { depth: 0.05, bevelEnabled: false, curveSegments: 14 }), '#d98a88');
      if (i === 1) {
        r.add(CORTINA, a * 2 - 0.12, 2.2, [x, 1.2, -0.12]);
        brillo.quad('#3b2a22', a * 2, h[3] - B, [x, y, -F]);
        mate.box(CHINO, [a * 2, 0.1 - B, 0.3], [x, (0.1 + B) / 2, -0.1]);
        r.add(OCHO, 0.17, 0.17, [x, h[3] + 0.17, 0.056]);
      } else {
        persiana.quad('#ffffff', a * 2, alto, [x, y, -F + 0.05]);
        if (i === 0) reja(brillo, [h[0] + 0.08, h[1] - 0.08, h[2] + 0.03, h[3] - 0.05], -0.02);
      }
    }
    // Ventanas altas, con el faldón ondulado.
    for (const h of altas) {
      const x = (h[0] + h[1]) / 2, [, , y0, y1] = h;
      const s = new THREE.Shape().moveTo(x - 0.56, y1 + 0.12).lineTo(x + 0.56, y1 + 0.12).lineTo(x + 0.56, y0 - 0.12).quadraticCurveTo(x + 0.5, y0 - 0.32, x + 0.28, y0 - 0.26).quadraticCurveTo(x + 0.14, y0 - 0.24, x, y0 - 0.46)
        .quadraticCurveTo(x - 0.14, y0 - 0.24, x - 0.28, y0 - 0.26).quadraticCurveTo(x - 0.5, y0 - 0.32, x - 0.56, y0 - 0.12).closePath();
      s.holes.push(new THREE.Path().moveTo(h[0], y0).lineTo(h[1], y0).lineTo(h[1], y1).lineTo(h[0], y1).closePath());
      piedra.add(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 6 }), CHINO);
      hueco(mate, brillo, h, ROSA, '#d7c9a8', 0.35);
      for (const [cx, cy, sx, sy] of [[x, y1, 0.84, 0.07], [x, y0, 0.84, 0.07], [h[0], (y0 + y1) / 2, 0.07, 0.6], [h[1], (y0 + y1) / 2, 0.07, 0.6]]) mate.box(ROSA, [sx, sy, 0.07], [cx, cy, 0.03]);
      reja(brillo, [h[0] + 0.05, h[1] - 0.05, y0 + 0.04, y1 - 0.04], 0.01);
    }
    // Zócalo, franja entre plantas y canto derecho.
    for (const [x0, x1] of [[0, P[0] - 0.02], [P[1] + 0.02, L]]) {
      piedra.box(CHINO, [x1 - x0, 0.24 - B, 0.06], [(x0 + x1) / 2, (0.24 + B) / 2, 0.03]);
      mate.box(ROSA, [x1 - x0, 0.06, 0.09], [(x0 + x1) / 2, 0.27, 0.045]);
    }
    piedra.box(CHINO, [L, 0.13, 0.03], [L / 2, 6.55, 0.015]);
    piedra.box(CHINO, [0.13, T - 0.5, 0.03], [L - 0.065, (T - 0.5) / 2 + 0.25, 0.015]);

    // Balcón corrido, con celosías por dentro de la baranda.
    const f = 0.55, b0 = 0.12, b1 = L - 0.06, bm = (b0 + b1) / 2;
    piedra.box(CHINO, [b1 - b0, 0.13, f], [bm, piso - 0.065, f / 2]);
    mate.box('#f3f1ea', [b1 - b0 + 0.06, 0.05, f + 0.05], [bm, piso - 0.155, f / 2]);
    mate.box('#e9e6dd', [b1 - b0 - 0.25, 0.14, f - 0.18], [bm, piso - 0.25, (f - 0.18) / 2]);
    baranda(brillo, [b0 + 0.03, piso, f - 0.03], [b1 - 0.03, piso, f - 0.03], 0.95);
    for (const q of [b0 + 0.03, b1 - 0.03]) baranda(brillo, [q, piso, 0], [q, piso, f - 0.03], 0.95);
    for (const [x0, x1] of [[0.2, 1.75], [3.2, L - 0.12]]) {
      const n = Math.round((x1 - x0) / 0.4), s = (x1 - x0) / n;
      for (let i = 0; i < n; i++) for (const y of [0.24, 0.64]) r.add(CELOSIA, s, 0.4, [x0 + s * (i + 0.5), piso + y, f - 0.07]);
    }

    // Aire acondicionado, brazo de forja sin farol, contador y buzón.
    aparato(mate, brillo, 2.45, T - 1.1, 1, [2.72, 0.75, 0.55]);
    brillo.box(HIERRO, [0.02, 0.3, 0.02], [2.72, 5.85, 0.02]);
    brillo.rod(HIERRO, [2.72, 5.95, 0.02], [2.72, 5.95, 0.5], 0.012);
    for (const [z, q] of [[0.14, 0.08], [0.3, 0.06], [0.44, 0.045]]) brillo.add(new THREE.TorusGeometry(q, 0.01, 4, 10), HIERRO, [2.72, 5.95 - q, z], [0, Math.PI / 2, 0]);
    mate.box('#efeee9', [0.24, 0.3, 0.06], [2.32, 1.55, 0.03]);
    brillo.box('#8f9c86', [0.13, 0.15, 0.01], [2.34, 1.57, 0.065]);
    mate.box('#f3f2ee', [0.2, 0.36, 0.09], [2.31, 1.2, 0.045]);

    mate.box(ROSA, [L, 0.2, 0.1], [L / 2, T - 0.36, 0.05]);
    alero(mate, L, T, ROSA, 0.26);
    put(enMetros(piedra.done()), grano());
    put(enMetros(persiana.done()), lamas(), false);
    put(r.done(), calado());
    cerrar(put, mate, brillo);
    return group;
  },
};

// ---------- la alta de la esquina
const esquina: Fachada = {
  at: [104.03, -32.48], tono: '#f1f3f5',
  build(w) {
    const { L, B, T, group, put } = marco(w, 3);
    const mate = merge(), brillo = merge(), MURO = '#f4f5f6', CREMA = '#d9c9a4';
    const V: Rect = [1.2, 1.95, 1.25, 1.95], P: Rect = [2.6, 3.5, B, 2.15], C1: Rect = [2.1, 2.95, 5.35, 7.4], C2: Rect = [2.55, 3.4, 8.05, 10.05], chica: Rect = [3.7, 4.1, 6.55, 7.15];
    pared(mate, MURO, L, B, T, [V, P, C1, C2, chica]);
    for (const h of [C1, C2]) {
      hueco(mate, brillo, h, ROSA, '#d6b083', 1);
      for (const x of [h[0] - 0.05, h[1] + 0.05]) mate.box('#cf8a80', [0.1, h[3] - h[2] + 0.1, 0.04], [x, (h[2] + h[3]) / 2 + 0.05, 0.02]);
      for (const [y, s] of [[0.08, 0.3], [0.22, 0.42]]) mate.box('#cf8a80', [h[1] - h[0] + s, 0.07, 0.07], [(h[0] + h[1]) / 2, h[3] + y, 0.035]);
    }
    hueco(mate, brillo, chica, '#e4e3df', '#ffffff', 0);
    hueco(mate, brillo, V, '#e4e3df', '#ffffff', 0);
    for (const [x0, x1, y0, y1] of [V, P]) {
      for (const x of [x0 - 0.06, x1 + 0.06]) mate.box(CREMA, [0.12, y1 - Math.max(y0, 0) + 0.12, 0.03], [x, (y1 + Math.max(y0, 0)) / 2 + 0.06, 0.015]);
      mate.box(CREMA, [x1 - x0, 0.12, 0.03], [(x0 + x1) / 2, y1 + 0.06, 0.015]);
    }
    brillo.box('#7f8986', [P[1] - P[0], P[3] - B, 0.05], [(P[0] + P[1]) / 2, (P[3] + B) / 2, -0.12]);
    for (let y = 0.25; y < 2.1; y += 0.14) brillo.box('#69726f', [P[1] - P[0], 0.012, 0.01], [(P[0] + P[1]) / 2, y, -0.09]);
    mate.box('#a8564c', [0.62, 0.55 - B, 0.05], [4.2, (0.55 + B) / 2, 0.025]);

    // Dos balcones que doblan hacia la plaza.
    for (const [y, x1] of [[5.35, 3.3], [8.05, 3.75]]) {
      const x0 = -0.55, f = 0.7;
      mate.box('#f0f1f1', [x1 - x0, 0.22, f], [(x0 + x1) / 2, y - 0.11, f / 2]);
      baranda(brillo, [x0 + 0.04, y, f - 0.04], [x1 - 0.04, y, f - 0.04], 0.95);
      baranda(brillo, [x1 - 0.04, y, 0], [x1 - 0.04, y, f - 0.04], 0.95);
      baranda(brillo, [x0 + 0.04, y, 0], [x0 + 0.04, y, f - 0.04], 0.95);
    }
    aparato(mate, brillo, 1.55, 4.35);
    aparato(mate, brillo, 2.65, 3.75, 0.95);
    aparato(mate, brillo, 3.55, 4.45, 0.95);
    mate.rod('#dedfdf', [L - 0.08, 0.1, 0.05], [L - 0.08, T - 0.3, 0.05], 0.035, 6);
    mate.box('#b06a56', [L, 0.1, 0.32], [L / 2, T - 0.1, 0.16]);
    for (let x = 0.12; x < L; x += 0.24) mate.rod('#c08a62', [x, T, 0.1], [x, T - 0.06, 0.44], 0.075, 6);
    cerrar(put, mate, brillo);
    return group;
  },
};

export const PANADERIA: Fachada[] = [casa6, casa8, esquina];
