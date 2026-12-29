/** Lo común a las fachadas de negocios hechas a mano: lienzos para rótulos y la pared con sus huecos. */
import * as THREE from 'three';
import type { merge } from './geo';
import type { Fachada } from './locales';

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
  return { L, loc, B: bot - y0, T: top - y0, group, put, suelo: (x: number, z: number) => suelo(x, z) - y0 };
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
