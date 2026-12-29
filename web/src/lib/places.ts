/** Sitios de OpenStreetMap: pistas, piscinas, zonas infantiles, bancos, fuentes y rótulos con su nombre.
 *  Dónde están y cómo se llaman es dato; el aspecto (colores, líneas, mobiliario y dónde va el rótulo) es aproximado. */
import * as THREE from 'three';
import { merge } from './geo';
import { LOCALES } from './locales';
import type { Place, Town } from './town';

export interface Spot { name: string; e: number; n: number; yaw: number } // donde colocarse para verlo
type P = [number, number];

const ring2 = (r: ArrayLike<number>): P[] => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
const ring = (p: Place) => ring2(p.xy);
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const centre = (r: P[]): P => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];

function inside(e: number, n: number, r: P[]) {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > n !== r[j][1] > n && e < ((r[j][0] - r[i][0]) * (n - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
}

/** El punto de calle más cercano (de las que tienen nombre si las hay a mano). */
function road(t: Town, p: P) {
  let best = Infinity, at: P = p;
  for (const r of t.roads) {
    for (let i = 2; i < r.pts.length; i += 2) {
      const ax = r.pts[i - 2], ay = r.pts[i - 1], dx = r.pts[i] - ax, dy = r.pts[i + 1] - ay;
      const k = Math.min(1, Math.max(0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
      const q: P = [ax + dx * k, ay + dy * k], d = dist(p, q) + (r.name ? 0 : 6);
      if (d < best) { best = d; at = q; }
    }
  }
  return { d: best, at };
}

/** Superficie pegada al terreno: se trocea hasta que los triángulos miden menos de 2,5 m. */
export function drape(t: Town, pos: number[], col: number[], tri: P[], color: THREE.Color, up: number) {
  const [a, b, c] = tri;
  const sides = [dist(a, b), dist(b, c), dist(c, a)];
  const long = sides.indexOf(Math.max(...sides));
  if (sides[long] > 2.5) {
    const p = tri[long], q = tri[(long + 1) % 3], o = tri[(long + 2) % 3], m = lerp(p, q, 0.5);
    drape(t, pos, col, [p, m, o], color, up);
    drape(t, pos, col, [m, q, o], color, up);
    return;
  }
  const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
  for (const p of ccw ? [a, b, c] : [a, c, b]) {
    pos.push(p[0], t.height(p[0], p[1]) + up, -p[1]);
    col.push(color.r, color.g, color.b);
  }
}

function surface() {
  const pos: number[] = [], col: number[] = [];
  return {
    pos, col,
    fill(t: Town, r: P[], color: string, up: number) {
      const c = new THREE.Color(color), v = r.map(([x, y]) => new THREE.Vector2(x, y));
      for (const f of THREE.ShapeUtils.triangulateShape(v, [])) drape(t, pos, col, f.map((i) => r[i]), c, up);
    },
    line(t: Town, a: P, b: P, color = '#f4f2ea', width = 0.12, up = 0.09) {
      const L = dist(a, b) || 1, nx = (-(b[1] - a[1]) / L) * width / 2, ny = ((b[0] - a[0]) / L) * width / 2;
      const p: P[] = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
      this.fill(t, p, color, up);
    },
    mesh() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({
        vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      }));
      m.receiveShadow = true;
      return m;
    },
  };
}

type Furniture = ReturnType<typeof merge>;

const COURT: Record<string, string> = { tennis: '#3f7d63', basketball: '#b4673f', soccer: '#5c8a45', multi: '#8d4f43' };

/** Pista: color según el deporte, líneas sobre su rectángulo y porterías, canastas o red. */
function court(t: Town, s: ReturnType<typeof surface>, g: Furniture, p: Place) {
  const r = ring(p), sport = p.s && COURT[p.s] ? p.s : 'multi';
  s.fill(t, r, COURT[sport], 0.05);
  // Marco: el lado más largo manda la orientación.
  let k = 0;
  for (let i = 1; i < r.length; i++) if (dist(r[i], r[(i + 1) % r.length]) > dist(r[k], r[(k + 1) % r.length])) k = i;
  const a = r[k], b = r[(k + 1) % r.length], L = dist(a, b);
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  const uv = r.map(([x, y]): P => [(x - a[0]) * ux + (y - a[1]) * uy, -(x - a[0]) * uy + (y - a[1]) * ux]);
  const u0 = Math.min(...uv.map((q) => q[0])) + 0.6, u1 = Math.max(...uv.map((q) => q[0])) - 0.6;
  const v0 = Math.min(...uv.map((q) => q[1])) + 0.6, v1 = Math.max(...uv.map((q) => q[1])) - 0.6;
  const W = u1 - u0, H = v1 - v0;
  if (W < 6 || H < 4) return;
  const at = (u: number, v: number): P => [a[0] + ux * u - uy * v, a[1] + uy * u + ux * v];
  const line = (u: number, v: number, x: number, y: number) => s.line(t, at(u, v), at(x, y));
  const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, heading = Math.atan2(uy, ux);
  line(u0, v0, u1, v0); line(u1, v0, u1, v1); line(u1, v1, u0, v1); line(u0, v1, u0, v0);
  line(um, v0, um, v1);
  const stand = (u: number, v: number) => { const [e, n] = at(u, v); return [e, t.height(e, n), -n] as [number, number, number]; };
  if (sport === 'tennis') {
    for (const u of [um - W * 0.27, um + W * 0.27]) line(u, v0 + H * 0.12, u, v1 - H * 0.12);
    line(u0, v0 + H * 0.12, u1, v0 + H * 0.12); line(u0, v1 - H * 0.12, u1, v1 - H * 0.12);
    line(um - W * 0.27, vm, um + W * 0.27, vm);
    g.rod('#e8e6e0', stand(um, v0).map((x, i) => (i === 1 ? x + 1 : x)) as [number, number, number],
      stand(um, v1).map((x, i) => (i === 1 ? x + 1 : x)) as [number, number, number], 0.03);
    for (const v of [v0, vm, v1]) { const [x, y, z] = stand(um, v); g.rod('#2f3236', [x, y, z], [x, y + 1.05, z], 0.04); }
    return;
  }
  const R = Math.min(W, H) * 0.14;
  for (let i = 0; i < 24; i++) {
    const t0 = (i / 24) * Math.PI * 2, t1 = ((i + 1) / 24) * Math.PI * 2;
    line(um + Math.cos(t0) * R, vm + Math.sin(t0) * R, um + Math.cos(t1) * R, vm + Math.sin(t1) * R);
  }
  for (const [u, dir] of [[u0, 1], [u1, -1]]) {
    const half = sport === 'soccer' && W > 60 ? 3.66 : 1.5, tall = half > 2 ? 2.44 : 2;
    line(u, vm - H * 0.22, u + dir * W * 0.13, vm - H * 0.22);
    line(u + dir * W * 0.13, vm - H * 0.22, u + dir * W * 0.13, vm + H * 0.22);
    line(u + dir * W * 0.13, vm + H * 0.22, u, vm + H * 0.22);
    if (sport === 'basketball') {
      const [x, y, z] = stand(u, vm);
      g.rod('#5b6066', [x, y, z], [x, y + 3.05, z], 0.08);
      g.box('#f4f2ea', [0.06, 1.05, 1.8], [x, y + 3.35, z], [0, heading, 0]);
      const [ex, ey, ez] = stand(u + dir * 0.3, vm);
      g.add(new THREE.TorusGeometry(0.23, 0.02, 4, 14), '#e8622c', [ex, ey + 3.05, ez], [Math.PI / 2, 0, 0]);
      continue;
    }
    const posts = [-half, half].map((d) => stand(u, vm + d));
    for (const [x, y, z] of posts) g.rod('#f4f2ea', [x, y, z], [x, y + tall, z], 0.06);
    g.rod('#f4f2ea', [posts[0][0], posts[0][1] + tall, posts[0][2]], [posts[1][0], posts[1][1] + tall, posts[1][2]], 0.06);
  }
}

/** Piscina: lámina de agua horizontal con su borde. No se puede atravesar. */
function pool(t: Town, s: ReturnType<typeof surface>, g: Furniture, p: Place) {
  const r = ring(p), h = r.map(([e, n]) => t.height(e, n)), top = Math.max(...h) + 0.25;
  const water = new THREE.Color('#3f9fbe'), rim = '#e4ded0';
  const v = r.map(([x, y]) => new THREE.Vector2(x, y));
  for (const f of THREE.ShapeUtils.triangulateShape(v, [])) {
    let [a, b, c] = f.map((i) => r[i]);
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) { s.pos.push(q[0], top - 0.12, -q[1]); s.col.push(water.r, water.g, water.b); }
  }
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = dist(a, b), low = Math.min(h[i], h[(i + 1) % r.length]) - 0.3;
    const mid = lerp(a, b, 0.5);
    g.box(rim, [L + 0.4, top - low, 0.4], [mid[0], (top + low) / 2, -mid[1]], [0, Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
  }
  t.addSolid(new Float32Array(r.flat()));
}

/** Columpio y tobogán sobre suelo blando. */
function playground(t: Town, s: ReturnType<typeof surface>, g: Furniture, p: Place) {
  const r = ring(p);
  s.fill(t, r, '#c9a46a', 0.04);
  const c = centre(r), size = Math.sqrt(Math.abs(THREE.ShapeUtils.area(r.map(([x, y]) => new THREE.Vector2(x, y)))));
  if (size < 5) return;
  const off = Math.min(2.5, size / 4);
  {
    const e = c[0] - off, n = c[1], y = t.height(e, n), z = -n;
    for (const x of [-1.3, 1.3]) for (const d of [-0.7, 0.7]) g.rod('#c8452f', [e + x, y, z + d], [e + x, y + 2.2, z], 0.05);
    g.rod('#c8452f', [e - 1.3, y + 2.2, z], [e + 1.3, y + 2.2, z], 0.06);
    for (const x of [-0.55, 0.55]) {
      for (const d of [-0.2, 0.2]) g.rod('#3a3f45', [e + x + d, y + 2.2, z], [e + x + d, y + 0.5, z], 0.012);
      g.box('#2f5f8f', [0.5, 0.05, 0.22], [e + x, y + 0.5, z]);
    }
  }
  const e = c[0] + off, n = c[1], y = t.height(e, n), z = -n;
  g.box('#e0b23c', [0.7, 0.08, 0.7], [e, y + 1.4, z]);
  for (const x of [-0.3, 0.3]) for (const d of [-0.3, 0.3]) g.rod('#2f5f8f', [e + x, y, z + d], [e + x, y + 1.9, z + d], 0.04);
  for (let i = 1; i < 6; i++) g.box('#2f5f8f', [0.6, 0.04, 0.1], [e, y + i * 0.23, z - 0.45]);
  g.box('#c8452f', [0.55, 0.06, 2.2], [e, y + 0.75, z + 1.28], [0.62, 0, 0]);
}

function benchGeometry() {
  const g = merge(), wood = '#8a5a33', iron = '#2f3236';
  for (const z of [-0.02, 0.12, 0.26]) g.box(wood, [1.6, 0.04, 0.11], [0, 0.45, z - 0.12]);
  for (const y of [0.64, 0.8]) g.box(wood, [1.6, 0.11, 0.04], [0, y, 0.22]);
  for (const x of [-0.7, 0.7]) {
    g.box(iron, [0.06, 0.45, 0.4], [x, 0.22, 0]);
    g.box(iron, [0.06, 0.45, 0.05], [x, 0.66, 0.23]);
  }
  return g.done();
}

/** Bancos mirando a la calle más cercana, o a donde diga `face`. */
export function benches(t: Town, list: P[], face = (p: P) => road(t, p).at) {
  const im = new THREE.InstancedMesh(benchGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), list.length);
  const o = new THREE.Object3D();
  list.forEach(([e, n], i) => {
    const q = face([e, n]), yaw = Math.atan2(-(q[0] - e), q[1] - n); // el respaldo, del otro lado
    o.position.set(e, t.height(e, n), -n);
    o.rotation.set(0, yaw, 0);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    t.addSolid(new Float32Array([[-0.7, -0.15], [0.7, -0.15], [0.7, 0.15], [-0.7, 0.15]]
      .flatMap(([x, y]) => [e + x * cos - y * sin, n + x * sin + y * cos])));
  });
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  return im;
}

/** Rótulo plano con el nombre, de 0,42 m de alto. */
function board(name: string, max: number) {
  const px = 64, cv = document.createElement('canvas'), c = cv.getContext('2d')!;
  const font = `600 ${px * 0.62}px system-ui, sans-serif`;
  c.font = font;
  cv.width = Math.ceil(c.measureText(name).width + px);
  cv.height = px;
  c.fillStyle = '#23303d';
  c.fillRect(0, 0, cv.width, px);
  c.strokeStyle = '#e9dfc4';
  c.lineWidth = 4;
  c.strokeRect(5, 5, cv.width - 10, px - 10);
  c.font = font;
  c.fillStyle = '#fff8e6';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(name, cv.width / 2, px / 2 + 2);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const h = Math.min(0.42, (0.42 * max) / ((0.42 * cv.width) / px));
  const w = (h * cv.width) / px;
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map })), w, h };
}

/** ¿Hay alguna copa de árbol entre dos puntos (o casi)? */
function hidden(t: Town, a: P, b: P) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  for (let i = 0; i < t.trees.length; i += 2) {
    const k = Math.min(1, Math.max(0, ((t.trees[i] - a[0]) * dx + (t.trees[i + 1] - a[1]) * dy) / l2));
    if (Math.hypot(t.trees[i] - a[0] - dx * k, t.trees[i + 1] - a[1] - dy * k) < 1.8) return true;
  }
  return false;
}

/** La pared libre donde va el rótulo de un sitio que es un edificio (o está dentro de uno). */
function wall(t: Town, p: Place) {
  const outline = ring(p), point = outline.length === 1;
  let best: { a: P; c: P; nx: number; ny: number; L: number; score: number; base: number } | null = null;
  for (const b of t.buildings) {
    const r = b.rings[0];
    let e = 0, n = 0;
    for (let i = 0; i < r.length; i += 2) { e += r[i]; n += r[i + 1]; }
    e /= r.length / 2; n /= r.length / 2;
    if (point ? Math.hypot(e - outline[0][0], n - outline[0][1]) > 25 : !inside(e, n, outline)) continue;
    for (let i = 0, k = 0; i < r.length; i += 2, k++) {
      const j = (i + 2) % r.length;
      const a: P = [r[i], r[i + 1]], c: P = [r[j], r[j + 1]], L = dist(a, c);
      if (L < 1.8 || b.neigh[k] !== 0) continue;
      const mid = lerp(a, c, 0.5), nx = (c[1] - a[1]) / L, ny = -(c[0] - a[0]) / L;
      if (t.blocked(mid[0] + nx, mid[1] + ny, 0.3)) continue;
      if (LOCALES.some((f) => dist(f.at, mid) < 1)) continue; // fachada modelada a mano
      // Un punto de OSM manda por cercanía; un recinto, por dar a la calle.
      const near = point ? dist(outline[0], lerp(a, c, Math.min(1, Math.max(0,
        ((outline[0][0] - a[0]) * (c[0] - a[0]) + (outline[0][1] - a[1]) * (c[1] - a[1])) / (L * L))))) * 3 : 0;
      const front: P = [mid[0] + nx * 4, mid[1] + ny * 4];
      const score = near + road(t, [mid[0] + nx * 1.5, mid[1] + ny * 1.5]).d - Math.min(L, 8) * 0.4 +
        (hidden(t, mid, front) ? 8 : 0);
      if (!best || score < best.score) {
        // Cota media del edificio, con la que build.ts coloca las ventanas.
        const all = b.rings.flatMap(ring2);
        const base = all.reduce((s, q) => s + t.height(q[0], q[1]), 0) / all.length;
        best = { a, c, nx, ny, L, score, base };
      }
    }
  }
  return best;
}

function signs(t: Town, group: THREE.Group, g: Furniture) {
  const spots: Spot[] = [], hung: { e: number; n: number; up: number }[] = [];
  for (const p of t.places) {
    const name = p.n ?? (p.k === 'doctors' ? 'Consultorio médico' : p.k === 'viewpoint' ? 'Mirador' : '');
    if (!name || p.k === 'pitch' || p.k === 'square') continue; // las plazas ya salen como calle
    const outline = ring(p);
    // Edificios y puntos comerciales: en la pared. Parques, recintos y miradores: en un poste.
    const open = p.k === 'park' || p.k === 'viewpoint' || p.k === 'fuel' || p.k === 'swimming_pool' ||
      (p.k === 'sports_centre' && !p.b);
    const w = open ? null : wall(t, p);
    let e: number, n: number, nx: number, ny: number, up: number, max = 3;
    if (w) {
      [e, n] = lerp(w.a, w.c, 0.5);
      ({ nx, ny } = w);
      const same = hung.filter((s) => Math.hypot(s.e - e, s.n - n) < 2.5).length;
      // Entre las ventanas bajas (acaban a 2,4 m de la cota del edificio) y las del primer piso.
      up = Math.max(2.78, w.base + 2.68 - t.height(e, n)) + same * 0.48;
      max = Math.min(w.L - 0.2, 4.5);
      hung.push({ e, n, up });
      e += nx * 0.2; n += ny * 0.2; // por delante de rejas (0,17 m)
    } else {
      // Junto al borde que da a la calle, un poco hacia dentro.
      const edge = outline.length === 1 ? outline : outline.flatMap((a, i) =>
        [0, 0.25, 0.5, 0.75].map((k) => lerp(a, outline[(i + 1) % outline.length], k)));
      const found = edge.map((q) => ({ q, ...road(t, q) })).filter((x) => x.d > 1.5).sort((a, b) => a.d - b.d)[0];
      if (!found) continue;
      const L = dist(found.q, found.at) || 1;
      nx = (found.at[0] - found.q[0]) / L; ny = (found.at[1] - found.q[1]) / L;
      [e, n] = [found.q[0] - nx * 0.4, found.q[1] - ny * 0.4];
      if (t.blocked(e, n, 0.3)) [e, n] = found.q;
      up = 2.25;
    }
    const ground = t.height(e, n), yaw = Math.atan2(nx, -ny);
    const front = board(name, max);
    front.mesh.position.set(e, ground + up, -n);
    front.mesh.rotation.y = yaw;
    group.add(front.mesh);
    if (!w) {
      const back = front.mesh.clone();
      back.rotation.y = yaw + Math.PI;
      group.add(back);
      for (const d of [-front.w / 2 + 0.1, front.w / 2 - 0.1]) {
        const x = e - ny * d, m = n + nx * d;
        g.rod('#2f3236', [x, t.height(x, m), -m], [x, ground + up - front.h / 2, -m], 0.035);
      }
    }
    // Para el buscador: unos metros delante, mirando al rótulo.
    let at: Spot | null = null;
    // Primero, sitios sin árboles en medio; si no hay ninguno, el que sea.
    for (const [d, clear] of [6, 4.5, 8, 3, 2, 10, 6, 4.5, 3, 2].map((d, i) => [d, i < 6 ? 1 : 0])) {
      const x = e + nx * d, m = n + ny * d;
      if (t.blocked(x, m, 0.4) || (clear && hidden(t, [x, m], [e, n]))) continue;
      at = { name, e: x, n: m, yaw: Math.atan2(-(e - x), n - m) };
      break;
    }
    if (p.n) spots.push(at ?? { name, e, n, yaw: 0 });
  }
  return spots.sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function buildPlaces(t: Town) {
  const group = new THREE.Group(), s = surface(), water = surface(), g = merge();
  const seats: P[] = [];
  for (const p of t.places) {
    if (p.k === 'bench' && p.xy.length === 2) seats.push([p.xy[0], p.xy[1]]);
    else if (p.k === 'drinking_water') {
      const [e, n] = p.xy, y = t.height(e, n);
      g.box('#9d978b', [0.3, 1, 0.3], [e, y + 0.5, -n]);
      g.box('#b9b3a6', [0.4, 0.1, 0.4], [e, y + 1.05, -n]);
      g.box('#9d978b', [0.7, 0.18, 0.5], [e, y + 0.09, -n - 0.35]);
      g.rod('#8a6d3b', [e, y + 0.8, -n - 0.15], [e, y + 0.74, -n - 0.33], 0.025);
    } else if (p.xy.length < 6) continue;
    else if (p.k === 'pitch') court(t, s, g, p);
    else if (p.k === 'swimming_pool') pool(t, water, g, p);
    else if (p.k === 'playground') playground(t, s, g, p);
  }
  const spots = signs(t, group, g);
  if (seats.length) group.add(benches(t, seats));
  if (s.pos.length) group.add(s.mesh());
  if (water.pos.length) {
    const m = water.mesh();
    m.material.userData.luz = 'agua';
    group.add(m);
  }
  g.box('#000', [0.001, 0.001, 0.001], [0, -50, 0]); // nunca vacío
  const solid = new THREE.Mesh(g.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  solid.castShadow = solid.receiveShadow = true;
  group.add(solid);
  return { group, spots };
}
