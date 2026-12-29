/** Asienta las calles en el terreno: llanas de lado a lado y con la pendiente de su rasante (`Road.z`, streets.py).
 *  La malla del relieve es de 5 m, más ancha que la mayoría de las calles, así que por donde pasan se afina a 1,25 m. */
import { isDirt, type Town } from './town';

const K = 4;
const FLAT = 1.9; // m llanos a cada lado de la calzada: la acera y un cuadro fino de margen
const FADE = 4; // m en los que se vuelve al terreno medido; casi siempre caen dentro de las casas
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export function levelStreets(t: Town) {
  const N = (t.n - 1) * K + 1, step = t.step / K, size = N * N;
  const sum = new Float32Array(size), weight = new Float32Array(size), blend = new Float32Array(size);
  const near = new Float32Array(size).fill(Infinity), level = new Float32Array(size);
  for (const r of t.roads) {
    if (!r.z?.length || !r.width || (isDirt(r) && r.width < 3)) continue;
    const half = r.width / 2, reach = half + FLAT + FADE, touched: number[] = [];
    let total = 0, run = 0;
    for (let i = 2; i < r.pts.length; i += 2) total += Math.hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]);
    const at = (s: number) => {
      const x = Math.min(r.z!.length - 1.0001, Math.max(0, (s / total) * (r.z!.length - 1))), i = Math.floor(x);
      return r.z![i] + (r.z![i + 1] - r.z![i]) * (x - i);
    };
    // Por cada punto de la malla, el sitio más cercano de esta calle.
    for (let i = 2; i < r.pts.length; i += 2) {
      const ax = r.pts[i - 2], ay = r.pts[i - 1], dx = r.pts[i] - ax, dy = r.pts[i + 1] - ay, L = Math.hypot(dx, dy);
      if (!L) continue;
      const lim = (v: number) => Math.min(N - 1, Math.max(0, v));
      const y0 = lim(Math.ceil((Math.min(ay, ay + dy) - reach + t.half) / step)), y1 = lim(Math.floor((Math.max(ay, ay + dy) + reach + t.half) / step));
      const x0 = lim(Math.ceil((Math.min(ax, ax + dx) - reach + t.half) / step)), x1 = lim(Math.floor((Math.max(ax, ax + dx) + reach + t.half) / step));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const e = x * step - t.half - ax, n = y * step - t.half - ay, k = Math.min(1, Math.max(0, (e * dx + n * dy) / (L * L)));
          const d = Math.hypot(e - dx * k, n - dy * k), q = y * N + x;
          if (d >= reach || d >= near[q]) continue;
          if (near[q] === Infinity) touched.push(q);
          near[q] = d;
          level[q] = at(run + L * k);
        }
      run += L;
    }
    // Donde se juntan varias manda la más próxima, sin saltos.
    for (const q of touched) {
      const a = 1 - smooth((near[q] - half - FLAT) / FADE), w = (a * half) ** 2 / (near[q] / half + 0.15) ** 5; // una senda apenas mueve la calle a la que sale
      sum[q] += w * level[q]; weight[q] += w;
      blend[q] = Math.max(blend[q], a);
      near[q] = Infinity;
    }
  }
  const h = level, cell = new Uint8Array((t.n - 1) ** 2);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const q = y * N + x, relief = t.natural(x * step - t.half, y * step - t.half);
      h[q] = blend[q] && weight[q] ? relief + (sum[q] / weight[q] - relief) * blend[q] : relief;
      if (!blend[q]) continue;
      for (const j of y % K ? [Math.floor(y / K)] : [y / K - 1, y / K])
        for (const i of x % K ? [Math.floor(x / K)] : [x / K - 1, x / K])
          if (i >= 0 && j >= 0 && i < t.n - 1 && j < t.n - 1) cell[j * (t.n - 1) + i] = 1;
    }
  t.fine = { k: K, n: N, h, cell };
  for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) t.heights[j * t.n + i] = h[j * K * N + i * K];
}

/** Cambia la altura del terreno en un recuadro [este, norte], que pasa a la malla fina. `change` no debe tocar su borde. */
export function reshape(t: Town, [e0, n0]: [number, number], [e1, n1]: [number, number], change: (e: number, n: number, h: number) => number) {
  const { k, n, h, cell } = t.fine!, step = t.step, m = t.n - 1;
  const lim = (v: number) => Math.min(m - 1, Math.max(0, Math.floor((v + t.half) / step)));
  const [i0, i1, j0, j1] = [lim(e0), lim(e1), lim(n0), lim(n1)];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cell[j * m + i] = 1;
  for (let y = j0 * k; y <= (j1 + 1) * k; y++)
    for (let x = i0 * k; x <= (i1 + 1) * k; x++) {
      const q = y * n + x;
      h[q] = change((x * step) / k - t.half, (y * step) / k - t.half, h[q]);
      if (!(x % k) && !(y % k)) t.heights[(y / k) * t.n + x / k] = h[q];
    }
}

/** Devuelve a la malla gruesa los cuadros que ya son casi planos: menos triángulos con el mismo suelo.
 *  Después de asentar calles, plaza y Amargura. */
export function simplify(t: Town, slack = 0.02) {
  const f = t.fine!, { k, n, h, cell } = f, m = t.n - 1, H = t.heights;
  /** Altura en el punto (x, y) del cuadro (i, j) sobre los dos triángulos gruesos. */
  const flat = (i: number, j: number, x: number, y: number) => {
    const a = H[j * t.n + i], b = H[j * t.n + i + 1], c = H[(j + 1) * t.n + i], d = H[(j + 1) * t.n + i + 1], u = x / k, v = y / k;
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  const plain = (i: number, j: number) => {
    for (let y = 0; y <= k; y++) for (let x = 0; x <= k; x++) if (Math.abs(h[(j * k + y) * n + i * k + x] - flat(i, j, x, y)) > slack) return false;
    return true;
  };
  const freed: [number, number][] = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) if (cell[j * m + i] && plain(i, j)) freed.push([i, j]);
  for (const [i, j] of freed) {
    cell[j * m + i] = 0;
    // El borde queda recto también para el cuadro fino de al lado: sin grietas.
    for (let y = 0; y <= k; y++) for (let x = 0; x <= k; x++) h[(j * k + y) * n + i * k + x] = flat(i, j, x, y);
  }
}
