/** Lo común a las fachadas de negocios hechas a mano: lienzos para rótulos y la pared con sus huecos. */
import * as THREE from 'three';
import type { merge, V } from './geo';
import type { Fachada } from './locales';
import { pulir } from './realismo';

export type Piezas = ReturnType<typeof merge>;
export const HIERRO = '#212327';

/** x0, x1, y0, y1: metros desde la izquierda de la pared y altura sobre la acera de la entrada. */
export type Rect = [x0: number, x1: number, y0: number, y1: number];

export function lienzo(w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  pinta(cv.getContext('2d')!);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
export const azar = (i: number) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
export const placa = (r: Rect, z: number) =>
  new THREE.PlaneGeometry(r[1] - r[0], r[3] - r[2]).translate((r[0] + r[1]) / 2, (r[2] + r[3]) / 2, z);

/** Lo que alumbra de noche un cartel: dónde está, su color y su fuerza (1 = un rótulo normal). */
export interface Luz { e: number; n: number; y: number; color: string; k: number }
export const LUCES: Luz[] = [];

/** Grupo en coordenadas de la pared (x a lo largo, y hacia arriba, z hacia la calle), con la altura 0 en la acera de `x`. */
export function marco({ a, c, bot, top, height }: Parameters<Fachada['build']>[0], x: number) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L;
  const suelo = (x: number, z: number) => height(a[0] + ux * x + uy * z, a[1] + uy * x - ux * z);
  const y0 = suelo(x, 0.4), group = new THREE.Group();
  group.position.set(a[0], y0, -a[1]);
  group.rotation.y = Math.atan2(uy, ux);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = shadow; o.receiveShadow = true;
    group.add(o);
  };
  /** Un punto del pueblo, en coordenadas de la pared. */
  const loc = (e: number, n: number) => ({ x: (e - a[0]) * ux + (n - a[1]) * uy, z: (e - a[0]) * uy - (n - a[1]) * ux });
  /** Un cartel encendido: tiñe de su color la calle y la pared. `z`, por delante de la pared (0,5 m o más). */
  const luz = (x: number, y: number, z: number, color: string, k = 1) =>
    LUCES.push({ e: a[0] + ux * x + uy * z, n: a[1] + uy * x - ux * z, y: y0 + y, color, k });
  return { L, loc, luz, B: bot - y0, T: top - y0, group, put, suelo: (x: number, z: number) => suelo(x, z) - y0 };
}

/** Coordenadas de textura en metros, según hacia dónde mira cada cara: para ladrillo y piedra que no se deforman. */
export function enMetros(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    uv[i * 2] = x > z && x > y ? p.getZ(i) : p.getX(i);
    uv[i * 2 + 1] = y > x && y > z ? p.getZ(i) : p.getY(i);
  }
  return g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** La pared lisa de L metros entre las cotas B y T, menos sus huecos. */
export function pared(m: ReturnType<typeof merge>, color: string, L: number, B: number, T: number, huecos: Rect[]) {
  const xs = [...new Set([0, L, ...huecos.flatMap((h) => [h[0], h[1]])])].sort((p, q) => p - q);
  const ys = [...new Set([B, T, ...huecos.flatMap((h) => [h[2], h[3]])])].sort((p, q) => p - q);
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < ys.length; j++) {
      const x = (xs[i] + xs[i - 1]) / 2, y = (ys[j] + ys[j - 1]) / 2;
      if (huecos.some((h) => x > h[0] && x < h[1] && y > h[2] && y < h[3])) continue;
      m.quad(color, xs[i] - xs[i - 1], ys[j] - ys[j - 1], [x, y, 0]);
    }
}

/** Barandilla de hierro entre dos puntos, con remate de volutas insinuado. */
export function baranda(m: Piezas, a: V, b: V, alto: number, volutas = false) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), giro = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), n = Math.max(2, Math.round(L / 0.12));
  const en = (k: number, y: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + y, a[2] + (b[2] - a[2]) * k];
  for (const y of volutas ? [0.05, alto * 0.72, alto] : [0.05, alto]) m.box(HIERRO, [L, 0.03, 0.03], en(0.5, y), [0, giro, 0]);
  for (let i = 0; i <= n; i++) m.box(HIERRO, [0.016, alto, 0.016], en(i / n, alto / 2));
  if (volutas) for (let i = 0; i < n; i += 2) m.box(HIERRO, [0.09, 0.09, 0.012], en((i + 1) / n, alto * 0.86), [0, giro, Math.PI / 4]);
}
/** Reja de ventana, sobrepuesta a la pared. */
export function reja(m: Piezas, [x0, x1, y0, y1]: Rect, z = 0.09) {
  const n = Math.round((x1 - x0) / 0.12);
  for (let i = 0; i <= n; i++) m.box(HIERRO, [0.016, y1 - y0, 0.016], [x0 + ((x1 - x0) * i) / n, (y0 + y1) / 2, z]);
  for (const y of [y0, y0 + 0.22, y1 - 0.22, y1]) m.box(HIERRO, [x1 - x0, 0.022, 0.022], [(x0 + x1) / 2, y, z]);
  for (const x of [x0, x1]) for (const y of [y0 + 0.1, y1 - 0.1]) m.box(HIERRO, [0.02, 0.02, z], [x, y, z / 2]);
}
/** Hueco metido hacia dentro: jambas, cristal o persiana. */
export function hueco(m: Piezas, brillo: Piezas, [x0, x1, y0, y1]: Rect, jamba: string, persiana: string, bajada: number, z = 0) {
  const F = 0.16, x = (x0 + x1) / 2, y = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
  for (const [q, s] of [[x0, 1], [x1, -1]]) m.quad(jamba, F, h, [q, y, z - F / 2], [0, (s * Math.PI) / 2, 0]);
  m.quad(jamba, w, F, [x, y1, z - F / 2], [Math.PI / 2, 0, 0]);
  m.quad(jamba, w, F, [x, y0, z - F / 2], [-Math.PI / 2, 0, 0]);
  brillo.quad('#2b333c', w, h, [x, y, z - F + 0.01]);
  brillo.box('#5a4436', [0.05, h, 0.03], [x, y, z - F + 0.03]);
  if (bajada) m.box(persiana, [w, h * bajada, 0.03], [x, y1 - (h * bajada) / 2, z - F + 0.05]);
}
export function cerrar(put: ReturnType<typeof marco>['put'], mate: Piezas, brillo: Piezas | null) {
  put(mate.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  if (brillo) put(brillo.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'oscuro'));
}
export const numero = (n: string) => pulir(new THREE.MeshLambertMaterial({ map: lienzo(128, 96, (c) => {
  c.fillStyle = '#f7f3e8'; c.fillRect(0, 0, 128, 96); c.strokeStyle = '#2f4c86'; c.lineWidth = 6; c.strokeRect(6, 6, 116, 84);
  c.fillStyle = '#1b222b'; c.font = '700 58px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 64, 51);
}) }), 'azulejo');

/** Aparejo de ladrillo: 1 x 1 m, con cuatro piezas por hilada. */
export const aparejo = (tono: [number, number, number], llaga: string, hiladas: number) => lienzo(256, 512, (c) => {
  c.fillStyle = llaga; c.fillRect(0, 0, 256, 512);
  const h = 512 / hiladas;
  for (let y = 0; y < hiladas; y++)
    for (let x = -1; x < 4; x++) {
      const v = 0.88 + azar((y * 5 + ((x + 4) % 4)) * 3 + hiladas) * 0.22;
      c.fillStyle = `rgb(${tono.map((k) => Math.min(255, Math.round(k * v))).join(',')})`;
      c.fillRect(x * 64 + (y % 2) * 32 + 2, y * h + 1.5, 60, h - 3);
    }
});
export const material = (map: THREE.CanvasTexture) => {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshLambertMaterial({ map });
};
// Un material para todas las paredes iguales.
export const unico = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
