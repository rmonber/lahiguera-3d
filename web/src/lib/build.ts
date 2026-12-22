/** Convierte Town en geometría Three.js. Mundo: x = este, y = altura, z = -norte. */
import * as THREE from 'three';
import type { Building, Town } from './town';

const FLOOR = 3;
const WALLS = ['#f6f2e8', '#fbf9f3', '#f1eadb', '#f7f4ee', '#ead9b8', '#e3c9a0'];
const PLINTH = ['#8d8378', '#a8694a', '#b9a88c', '#6f7d86'];
const ROOFS = ['#a9623f', '#b57049', '#99583a', '#b98058'];
const TERRACES = ['#b9927a', '#c3ad98', '#a98a76', '#bdb3a6'];

/** Ruido determinista: el pueblo sale idéntico en cada carga. */
const rnd = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const pick = (a: string[], i: number, k: number) => a[Math.floor(rnd(i, k) * a.length)];

class Mesher {
  pos: number[] = []; col: number[] = [];
  private c = new THREE.Color();
  /** v = [este, altura, norte]; antihorario visto desde fuera. */
  tri(a: number[], b: number[], c: number[]) {
    for (const p of [a, b, c]) {
      this.pos.push(p[0], p[1], -p[2]);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
  }
  quad(a: number[], b: number[], c: number[], d: number[]) { this.tri(a, b, c); this.tri(a, c, d); }
  color(hex: string) { this.c.set(hex); }
  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** Matrices de paneles verticales (ventanas y puertas) para InstancedMesh. */
class Panels {
  m: THREE.Matrix4[] = [];
  add(e: number, y: number, n: number, nx: number, ny: number, w: number, h: number, off: number) {
    const o = new THREE.Object3D();
    o.position.set(e + nx * off, y, -(n + ny * off));
    o.rotation.y = Math.atan2(nx, -ny);
    o.scale.set(w, h, 1);
    o.updateMatrix();
    this.m.push(o.matrix);
  }
  mesh(mat: THREE.Material) {
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, this.m.length);
    this.m.forEach((x, i) => im.setMatrixAt(i, x));
    im.frustumCulled = false;
    return im;
  }
}

function roof(ms: Mesher, b: Building, y: number, id: number) {
  const r = b.rings[0];
  const P = (i: number, h = y) => [r[(i % 4) * 2], h, r[(i % 4) * 2 + 1]];
  const len = (i: number) => Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[2] - P(i)[2]);
  const area = Math.abs(THREE.ShapeUtils.area(toV2(r)));
  const flat = b.eave > 0 && b.rise === 0; // azotea medida
  ms.color(area > 400 ? '#a39c92' : flat ? pick(TERRACES, id, 3) : pick(ROOFS, id, 3));
  if (!flat && b.rings.length === 1 && r.length === 8 && area < 400) {
    // Cuadrilátero: dos aguas con cumbrera paralela al lado largo.
    const k = len(0) + len(2) >= len(1) + len(3) ? 0 : 1;
    const rise = b.rise || Math.min(2.2, ((len(k + 1) + len(k + 3)) / 4) * 0.35);
    const mid = (a: number[], c: number[]) => [(a[0] + c[0]) / 2, y + rise, (a[2] + c[2]) / 2];
    const [p0, p1, p2, p3] = [P(k), P(k + 1), P(k + 2), P(k + 3)];
    const m0 = mid(p3, p0), m1 = mid(p1, p2);
    ms.quad(p0, p1, m1, m0);
    ms.quad(p2, p3, m0, m1);
    ms.color(pick(WALLS, id, 1)); // hastiales
    ms.tri(p1, p2, m1);
    ms.tri(p3, p0, m0);
    return;
  }
  const holes = b.rings.slice(1).map(toV2);
  const all = [toV2(r), ...holes].flat();
  for (const t of THREE.ShapeUtils.triangulateShape(toV2(r), holes)) {
    const [p, q, s] = t.map((i) => [all[i].x, y, all[i].y]);
    const ccw = (q[0] - p[0]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[0] - p[0]) > 0;
    ccw ? ms.tri(p, q, s) : ms.tri(p, s, q);
  }
}

const toV2 = (r: Float32Array) =>
  Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2], r[i * 2 + 1]));

export function buildTown(t: Town) {
  const group = new THREE.Group();
  const ms = new Mesher();
  const lit = new Panels(), dark = new Panels(), frames = new Panels(), doors = new Panels();

  t.buildings.forEach((b, id) => {
    let sum = 0, cnt = 0, low = Infinity;
    for (const r of b.rings)
      for (let i = 0; i < r.length; i += 2) {
        const h = t.height(r[i], r[i + 1]);
        sum += h; cnt++; low = Math.min(low, h);
      }
    const g = sum / cnt, bot = low - 0.5, top = g + (b.eave || b.floors * FLOOR);
    const floorH = b.eave ? Math.min(Math.max(b.eave / b.floors, 2.4), 3.8) : FLOOR;
    let k = 0;
    for (const r of b.rings)
      for (let i = 0; i < r.length; i += 2, k++) {
        const j = (i + 2) % r.length;
        const a = [r[i], r[i + 1]], c = [r[j], r[j + 1]];
        const dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy);
        if (L < 0.05) continue;
        const nx = dy / L, ny = -dx / L, nb = b.neigh[k];
        ms.color(pick(WALLS, id, 1));
        ms.quad([a[0], bot, a[1]], [c[0], bot, c[1]], [c[0], top, c[1]], [a[0], top, a[1]]);
        if (nb === 0 && rnd(id, 2) < 0.6) {
          // Zócalo que acompaña la pendiente de la calle.
          const q = (p: number[], h: number) => [p[0] + nx * 0.03, h, p[1] + ny * 0.03];
          ms.color(pick(PLINTH, id, 4));
          ms.quad(q(a, bot), q(c, bot), q(c, t.height(c[0], c[1]) + 0.9), q(a, t.height(a[0], a[1]) + 0.9));
        }
        const slots = Math.floor(L / 2.6);
        const doorSlot = k === b.door ? Math.floor(slots / 2) : -1;
        if (k === b.door) {
          const s = slots ? (doorSlot + 0.5) / slots : 0.5;
          const e = a[0] + dx * s, n = a[1] + dy * s, h = t.height(e, n);
          if (h + 2.3 < top) doors.add(e, h + 1.1, n, nx, ny, 1.1, 2.2, 0.06);
        }
        for (let f = nb; f < b.floors; f++)
          for (let s = 0; s < slots; s++) {
            const seed = id * 31 + k * 7 + f * 3 + s;
            if ((f === 0 && s === doorSlot) || rnd(seed, 5) < 0.15) continue;
            const w = (s + 0.5) / slots, e = a[0] + dx * w, n = a[1] + dy * w;
            const y = g + f * floorH + 1.7;
            if (y - 0.6 < t.height(e, n) + 0.95 || y + 0.7 > top) continue;
            frames.add(e, y, n, nx, ny, 1.1, 1.4, 0.05);
            (rnd(seed, 6) < 0.35 ? lit : dark).add(e, y, n, nx, ny, 0.9, 1.2, 0.08);
          }
      }
    roof(ms, b, top, id);
  });

  const litMat = new THREE.MeshLambertMaterial({ color: '#3a434a', emissive: '#ffb75e', emissiveIntensity: 0 });
  group.add(
    ms.mesh(),
    frames.mesh(new THREE.MeshLambertMaterial({ color: '#d8d0c2' })),
    dark.mesh(new THREE.MeshLambertMaterial({ color: '#3a434a' })),
    lit.mesh(litMat),
    doors.mesh(new THREE.MeshLambertMaterial({ color: '#5a3823' })),
  );
  return { group, litMat };
}

export function buildTerrain(t: Town, texSize: number) {
  const { n, step, half } = t;
  const pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2);
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  for (let j = 0, k = 0; j < n; j++)
    for (let i = 0; i < n; i++, k++) {
      pos.set([i * step - half, t.heights[k], half - j * step], k * 3);
      uv.set([i / (n - 1), j / (n - 1)], k * 2);
    }
  for (let j = 0, q = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++, q += 6) {
      const a = j * n + i; // misma diagonal que Town.height()
      idx.set([a, a + 1, a + n, a + 1, a + n + 1, a + n], q);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: groundTexture(t, texSize) }));
  m.receiveShadow = true;
  return m;
}

/** Pinta calles y suelo urbano en una textura: así no hay z-fighting con el relieve. */
function groundTexture(t: Town, size: number) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const s = size / (2 * t.half);
  const path = (p: Float32Array) => {
    for (let i = 0; i < p.length; i += 2)
      c[i ? 'lineTo' : 'moveTo']((p[i] + t.half) * s, (t.half - p[i + 1]) * s);
  };
  c.fillStyle = '#b39d6b';
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = rnd(i, 1) < 0.5 ? 'rgba(122,118,70,.16)' : 'rgba(206,184,132,.18)';
    c.beginPath();
    c.arc(rnd(i, 2) * size, rnd(i, 3) * size, (2 + rnd(i, 4) * 9) * s, 0, 7);
    c.fill();
  }
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = c.fillStyle = '#b8ab95';
  c.lineWidth = 9 * s;
  c.beginPath();
  for (const b of t.buildings) { path(b.rings[0]); c.closePath(); }
  c.stroke(); c.fill();
  for (const [extra, color] of [[1.8, '#c3bcae'], [0, '#8b8881']] as const) {
    c.strokeStyle = color;
    for (const r of t.roads) {
      c.lineWidth = (r.width + extra) * s;
      c.beginPath(); path(r.pts); c.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function buildTrees(t: Town) {
  const n = t.trees.length / 2;
  const trunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.12, 0.18, 2.4, 5), new THREE.MeshLambertMaterial({ color: '#6b4f38' }), n);
  const crown = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1.6, 1), new THREE.MeshLambertMaterial({ color: '#5d7441', flatShading: true }), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const e = t.trees[i * 2], m = t.trees[i * 2 + 1], y = t.height(e, m);
    // El modelo base mide 5 m.
    const s = t.treeH[i] ? t.treeH[i] / 5 : 0.8 + rnd(i, 1) * 0.5;
    o.scale.setScalar(s);
    o.rotation.y = rnd(i, 2) * 6;
    o.position.set(e, y + 1.2 * s, -m); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
    o.position.y = y + 3.4 * s; o.updateMatrix(); crown.setMatrixAt(i, o.matrix);
  }
  trunk.castShadow = crown.castShadow = true;
  trunk.frustumCulled = crown.frustumCulled = false;
  const g = new THREE.Group();
  g.add(trunk, crown);
  return g;
}
