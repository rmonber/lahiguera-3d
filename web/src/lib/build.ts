/** Convierte Town en geometría Three.js. Mundo: x = este, y = altura, z = -norte. */
import * as THREE from 'three';
import { facadeDetail } from './facades';
import { LOCALES, localEn } from './locales';
import { plaques } from './portals';
import { pulir } from './realismo';
import { rnd, styleOf, type Style } from './styles';
import { MASK, TEX, grounded, skinned, type Skin } from './textures';
import { byTile, TILE } from './tiles';
import { isDirt, type Building, type Town } from './town';

const FLOOR = 3;
type P3 = number[];
class Mesher {
  pos: number[] = []; col: number[] = []; tuv: number[] = []; mask: number[] = [];
  private c = new THREE.Color();
  private m = MASK.liso;
  /** v = [este, altura, norte]; antihorario visto desde fuera. `axis`: dirección (este, norte) de la textura en horizontal. */
  tri(a: P3, b: P3, c: P3, axis?: number[]) { this.face([a, b, c], axis ?? this.along(a, b, c), !!axis); }
  quad(a: P3, b: P3, c: P3, d: P3) { this.face([a, b, c, a, c, d], this.along(a, b, c)); }
  color(hex: string, skin: Skin = 'liso') { this.c.set(hex); this.m = MASK[skin]; }
  /** Horizontal de la cara, hacia la derecha según se mira desde fuera. */
  private along(a: P3, b: P3, c: P3) {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const ne = uz * vy - uy * vz, nn = uy * vx - ux * vy, l = Math.hypot(ne, nn); // normal, hacia fuera
    return l > 1e-6 ? [-nn / l, ne / l] : [1, 0];
  }
  /** `flat`: cubierta horizontal de varios triángulos; comparten origen para que la textura no se corte. */
  private face(pts: P3[], [te, tn]: number[], flat = false) {
    const [e0, y0, n0] = flat ? [0, pts[0][1], 0] : pts[0], shift = flat ? 0 : (e0 * 0.37 + n0 * 0.73) % 1;
    for (const p of pts) {
      const de = p[0] - e0, dn = p[2] - n0, deep = dn * te - de * tn, up = p[1] - y0;
      this.pos.push(p[0], p[1], -p[2]);
      this.col.push(this.c.r, this.c.g, this.c.b);
      // En vertical cuenta la altura; en los faldones, lo que se sube por ellos.
      this.tuv.push((de * te + dn * tn) / TEX + shift, (flat ? deep : Math.hypot(up, deep) * (up < 0 ? -1 : 1)) / TEX);
      this.mask.push(...this.m);
    }
  }
  mesh(m0: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('tuv', new THREE.Float32BufferAttribute(this.tuv, 2));
    g.setAttribute('skin', new THREE.Uint8BufferAttribute(this.mask, 4));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, m0);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** Matrices de paneles verticales (ventanas y puertas) para InstancedMesh. */
class Panels {
  m: THREE.Matrix4[] = [];
  c: (string | undefined)[] = [];
  add(e: number, y: number, n: number, nx: number, ny: number, w: number, h: number, off: number, color?: string) {
    const o = new THREE.Object3D();
    o.position.set(e + nx * off, y, -(n + ny * off));
    o.rotation.y = Math.atan2(nx, -ny);
    o.scale.set(w, h, 1);
    o.updateMatrix();
    this.m.push(o.matrix);
    this.c.push(color);
  }
  mesh(mat: THREE.Material) {
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, this.m.length);
    const c = new THREE.Color();
    this.m.forEach((x, i) => {
      im.setMatrixAt(i, x);
      if (this.c[i]) im.setColorAt(i, c.set(this.c[i]!));
    });
    im.computeBoundingSphere();
    return im;
  }
}

/** `eaveEdge`: arista que debe quedar con alero (si no, la cumbrera va paralela al lado largo). */
function roof(ms: Mesher, b: Building, y: number, st: Style, area: number, eaveEdge?: number) {
  const r = b.rings[0];
  const P = (i: number, h = y) => [r[(i % 4) * 2], h, r[(i % 4) * 2 + 1]];
  const len = (i: number) => Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[2] - P(i)[2]);
  const flat = b.eave > 0 && b.rise === 0; // azotea medida
  flat ? ms.color(st.terrace, st.roofSkin === 'chapa' ? 'chapa' : 'cal') : ms.color(st.roof, st.roofSkin);
  if (!flat && b.rings.length === 1 && r.length === 8 && area < 400) {
    // Cuadrilátero: dos aguas con cumbrera paralela al lado largo.
    const k = eaveEdge !== undefined ? eaveEdge % 2 : len(0) + len(2) >= len(1) + len(3) ? 0 : 1;
    const rise = b.rise || Math.min(2.2, ((len(k + 1) + len(k + 3)) / 4) * 0.35);
    const mid = (a: number[], c: number[]) => [(a[0] + c[0]) / 2, y + rise, (a[2] + c[2]) / 2];
    const [p0, p1, p2, p3] = [P(k), P(k + 1), P(k + 2), P(k + 3)];
    const m0 = mid(p3, p0), m1 = mid(p1, p2);
    ms.quad(p0, p1, m1, m0);
    ms.quad(p2, p3, m0, m1);
    ms.color(st.wall, st.wallSkin); // hastiales
    ms.tri(p1, p2, m1);
    ms.tri(p3, p0, m0);
    return;
  }
  // Tejado sin faldones conocidos: la textura sigue la pared más larga.
  let axis = [1, 0], best = 0;
  for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, dx = r[j] - r[i], dy = r[j + 1] - r[i + 1], L = Math.hypot(dx, dy);
    if (L > best) { best = L; axis = [dx / L, dy / L]; }
  }
  const holes = b.rings.slice(1).map(toV2);
  const all = [toV2(r), ...holes].flat();
  for (const t of THREE.ShapeUtils.triangulateShape(toV2(r), holes)) {
    const [p, q, s] = t.map((i) => [all[i].x, y, all[i].y]);
    const ccw = (q[0] - p[0]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[0] - p[0]) > 0;
    ccw ? ms.tri(p, q, s, axis) : ms.tri(p, s, q, axis);
  }
}

const toV2 = (r: Float32Array) =>
  Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2], r[i * 2 + 1]));

/** A cada portal, su pared: la arista libre más cercana (en metros desde su inicio). */
function placePortals(t: Town) {
  const best = t.portals.map(() => ({ d: 5, id: -1, k: -1, along: 0 }));
  const grid = new Map<string, number[]>(), key = (e: number, n: number) => `${Math.floor(e / 20)},${Math.floor(n / 20)}`;
  t.portals.forEach((p, i) => {
    for (const de of [-6, 0, 6])
      for (const dn of [-6, 0, 6]) {
        const k = key(p.e + de, p.n + dn), l = grid.get(k) ?? grid.set(k, []).get(k)!;
        if (!l.includes(i)) l.push(i);
      }
  });
  t.buildings.forEach((b, id) => {
    let k = 0;
    for (const r of b.rings)
      for (let i = 0; i < r.length; i += 2, k++) {
        const j = (i + 2) % r.length, ax = r[i], ay = r[i + 1], dx = r[j] - ax, dy = r[j + 1] - ay;
        const L = Math.hypot(dx, dy);
        if (b.neigh[k] !== 0 || L < 0.8) continue;
        for (const n of new Set([...(grid.get(key(ax, ay)) ?? []), ...(grid.get(key(ax + dx, ay + dy)) ?? [])])) {
          const p = t.portals[n];
          const s = Math.min(1, Math.max(0, ((p.e - ax) * dx + (p.n - ay) * dy) / (L * L)));
          const d = Math.hypot(p.e - ax - dx * s, p.n - ay - dy * s);
          if (d >= best[n].d) continue;
          best[n] = { d, id, k, along: s * L };
          p.nx = dy / L; p.ny = -dx / L;
        }
      }
  });
  const walls = new Map<number, Map<number, { along: number; num: string }[]>>();
  best.forEach((w, n) => {
    if (w.id < 0) return;
    const edges = walls.get(w.id) ?? walls.set(w.id, new Map()).get(w.id)!;
    (edges.get(w.k) ?? edges.set(w.k, []).get(w.k)!).push({ along: w.along, num: t.portals[n].num });
  });
  return walls;
}

export function buildTown(t: Town) {
  const group = new THREE.Group();
  const tiles = byTile(() => ({
    ms: new Mesher(), lit: new Panels(), dark: new Panels(), frames: new Panels(),
  }));

  const detail = facadeDetail();
  const plates = plaques(), portals = placePortals(t);
  /** ¿Da la pared a una calle? Solo esas llevan rejas, balcones y demás. */
  const faces = (e: number, n: number) => t.roads.some((r) => {
    for (let i = 2; i < r.pts.length; i += 2) {
      const ax = r.pts[i - 2], ay = r.pts[i - 1], dx = r.pts[i] - ax, dy = r.pts[i + 1] - ay;
      const k = Math.min(1, Math.max(0, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(e - ax - dx * k, n - ay - dy * k) < r.width / 2 + 5) return true;
    }
    return false;
  });

  t.buildings.forEach((b, id) => {
    const area = Math.abs(THREE.ShapeUtils.area(toV2(b.rings[0])));
    let st = styleOf(b, id, area);
    const { ms, lit, dark, frames } = tiles.at(b.rings[0][0], b.rings[0][1]);
    let sum = 0, cnt = 0, low = Infinity, high = -Infinity;
    for (const r of b.rings)
      for (let i = 0; i < r.length; i += 2) {
        const h = t.height(r[i], r[i + 1]), j = (i + 2) % r.length;
        // El alero se midió desde el terreno sin asentar las calles: así el tejado queda a su cota real.
        sum += b.eave && t.floor?.(r[i], r[i + 1]) === undefined ? t.natural(r[i], r[i + 1]) : h;
        cnt++; high = Math.max(high, h);
        low = Math.min(low, h, t.height((r[i] + r[j]) / 2, (r[i + 1] + r[j + 1]) / 2));
      }
    const mine = b.rings.flatMap((r) => Array.from({ length: r.length / 2 }, (_, k) => {
      const i = k * 2, j = (i + 2) % r.length;
      return localEn((r[i] + r[j]) / 2, (r[i + 1] + r[j + 1]) / 2, b.floors);
    })).filter((f) => f !== undefined);
    const own = mine.find((f) => f.top), tono = mine.find((f) => f.tono)?.tono;
    if (tono) st = { ...st, wall: tono, plinthOdds: 0 };
    const g = sum / cnt, bot = low - 0.5, top = own?.top?.((e, n) => t.height(e, n)) ?? Math.max(g + (b.eave || b.floors * FLOOR), Math.min(high, low + 1.5) + 2.2);
    const floorH = b.eave ? Math.min(Math.max(b.eave / b.floors, 2.4), 3.8) : FLOOR;
    let k = 0, eaveEdge: number | undefined;
    for (const r of b.rings)
      for (let i = 0; i < r.length; i += 2, k++) {
        const j = (i + 2) % r.length;
        const a = [r[i], r[i + 1]], c = [r[j], r[j + 1]];
        const dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy);
        if (L < 0.05) continue;
        const local = localEn((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, b.floors);
        if (local) {
          eaveEdge = local.hastial ? k + 1 : k;
          group.add(local.build({ a: [a[0], a[1]], c: [c[0], c[1]], bot, top, height: (e, n) => t.height(e, n) }));
          continue;
        }
        const nx = dy / L, ny = -dx / L, nb = b.neigh[k];
        ms.color(st.wall, st.wallSkin);
        ms.quad([a[0], bot, a[1]], [c[0], bot, c[1]], [c[0], top, c[1]], [a[0], top, a[1]]);
        const street = nb === 0 && faces((a[0] + c[0]) / 2 + nx * 2, (a[1] + c[1]) / 2 + ny * 2);
        const q = (p: number[], h: number, off: number) => [p[0] + nx * off, h, p[1] + ny * off];
        if (nb === 0 && rnd(id, 2) < st.plinthOdds * (street ? 1 : 0.6)) {
          // Zócalo que acompaña la pendiente de la calle, con su remate.
          const za = t.height(a[0], a[1]) + 0.9, zc = t.height(c[0], c[1]) + 0.9;
          ms.color(st.plinth, st.plinthSkin);
          ms.quad(q(a, bot, 0.03), q(c, bot, 0.03), q(c, zc, 0.03), q(a, za, 0.03));
          ms.color('#d9d2c3');
          ms.quad(q(a, za, 0.04), q(c, zc, 0.04), q(c, zc + 0.07, 0.04), q(a, za + 0.07, 0.04));
        }
        if (street) {
          // Alero: vuela un poco sobre la calle.
          ms.color(st.roof);
          ms.quad(q(a, top - 0.06, 0.22), q(c, top - 0.06, 0.22), q(c, top + 0.05, 0.22), q(a, top + 0.05, 0.22));
          ms.color('#b8ac98');
          ms.quad(q(a, top - 0.06, 0), q(c, top - 0.06, 0), q(c, top - 0.06, 0.22), q(a, top - 0.06, 0.22));
        }
        const slots = Math.floor(L / 2.6);
        // Puertas: donde hay portal; las paredes sin portal conocido, solo si el volumen no tiene ninguno.
        const here = portals.get(id)?.get(k);
        const slotOf = (along: number) => (slots ? Math.min(slots - 1, Math.floor((along / L) * slots)) : 0);
        const doors = new Map<number, string>(); // hueco -> número (o vacío)
        for (const p of here ?? []) if (!doors.has(slotOf(p.along))) doors.set(slotOf(p.along), p.num);
        if (k === b.door && !portals.has(id)) doors.set(slots ? Math.floor(slots / 2) : 0, '');
        const gateSlot = street && slots >= 2 && rnd(id, 8) < st.gates ? (doors.size ? 0 : Math.floor(rnd(id + k, 9) * slots)) : -1;
        for (const [slot, num] of doors) {
          const s = slots ? (slot + 0.5) / slots : 0.5;
          const e = a[0] + dx * s, n = a[1] + dy * s, h = t.height(e, n);
          if (h + 2.45 < top) {
            frames.add(e, h + 1.17, n, nx, ny, 1.36, 2.36, 0.045, '#d3cbba'); // jambas de piedra
            detail.add('door', e, h + 1.1, n, nx, ny, 0.065, 1.1, 2.2, st.door);
          }
          if (!num) continue;
          // La placa, a un lado de la puerta, sin salirse de la pared.
          const d = Math.min(L - 0.16, s * L + 0.95) / L;
          plates.list.push({ e: a[0] + dx * d + nx * 0.06, y: t.height(a[0] + dx * d, a[1] + dy * d) + 1.85, n: a[1] + dy * d + ny * 0.06, nx, ny, num });
        }
        for (let f = nb; f < b.floors; f++)
          for (let s = 0; s < slots; s++) {
            const seed = id * 31 + k * 7 + f * 3 + s;
            if (f === 0 && doors.has(s)) continue;
            const w = (s + 0.5) / slots, e = a[0] + dx * w, n = a[1] + dy * w;
            const h = t.height(e, n), y = g + f * floorH + 1.7;
            if (f === 0 && s === gateSlot && h + 2.5 < top) {
              // El portón de una nave es alto y ancho, si la pared da para ello.
              const tall = st.shed === 'nave' ? Math.min(3.6, top - h - 0.4) : 2.3, wide = st.shed === 'nave' ? Math.min(3.4, L / slots * 1.4) : 2.2;
              detail.add('gate', e, h + tall / 2, n, nx, ny, 0.07, wide, tall, st.gate);
              continue;
            }
            if (rnd(seed, 5) >= st.windows || y - 0.6 < h + 0.95 || y + 0.7 > top) continue;
            const balconied = street && f > nb && f > 0 && rnd(id + k, 15) < st.balcony && rnd(seed, 16) < 0.7;
            const tall = balconied ? 0.75 : 0; // puerta de balcón: baja hasta el suelo
            frames.add(e, y - tall / 2, n, nx, ny, 1.1, 1.4 + tall, 0.05, st.frame);
            (rnd(seed, 6) < 0.35 ? lit : dark).add(e, y - tall / 2, n, nx, ny, 0.9, 1.2 + tall, 0.08);
            if (!street) continue;
            if (balconied) detail.add('balcony', e, y - 1.45, n, nx, ny, 0.02);
            else {
              detail.add('sill', e, y - 0.74, n, nx, ny, 0);
              if (f === 0 && rnd(id, 17) < st.grille) detail.add('grille', e, y, n, nx, ny, 0);
            }
            if (rnd(seed, 18) < st.blinds)
              detail.add('blind', e, y + 0.62, n, nx, ny, 0.1, 0.94, 0.2 + rnd(seed, 19) * (balconied ? 1.2 : 0.75), st.blind);
          }
      }
    if (!mine.some((f) => f.terraza)) roof(ms, b, top, st, area, eaveEdge);
  });

  const litMat = new THREE.MeshLambertMaterial({ color: '#3a434a', emissive: '#ffb75e', emissiveIntensity: 0 });
  const solid = skinned(new THREE.MeshLambertMaterial({ vertexColors: true }));
  solid.userData.chapas = true;
  const flat = (color: string) => new THREE.MeshLambertMaterial({ color });
  const frameMat = pulir(flat('#ffffff'), 'plastico'), darkMat = flat('#3a434a');
  litMat.userData.luz = darkMat.userData.luz = 'vidrio';
  for (const p of tiles.all()) {
    group.add(p.ms.mesh(solid));
    for (const [panels, mat] of [[p.frames, frameMat], [p.dark, darkMat], [p.lit, litMat]] as const)
      if (panels.m.length) group.add(panels.mesh(mat));
  }
  const near = detail.build(), numbers = plates.build();
  group.add(near.group, numbers.group);
  const update = (e: number, n: number, aerial: boolean) => { near.update(e, n, aerial); numbers.update(e, n, aerial); };
  return { group, litMat, detail: update };
}

export function buildTerrain(t: Town, texSize: number) {
  const { n, step, half, fine: f } = t, pos: number[] = [], uv: number[] = [];
  const add = (x: number, y: number, h: number) => { // en cuadros de la malla gruesa
    pos.push(x * step - half, h, half - y * step);
    uv.push(x / (n - 1), y / (n - 1));
  };
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) add(i, j, t.heights[k]);
  // Los puntos de la malla fina se crean al usarlos; los que coinciden con la gruesa son los mismos.
  const made = new Map<number, number>();
  const at = (x: number, y: number) => {
    if (!(x % f!.k) && !(y % f!.k)) return (y / f!.k) * n + x / f!.k;
    const q = y * f!.n + x;
    let v = made.get(q);
    if (v === undefined) { made.set(q, (v = pos.length / 3)); add(x / f!.k, y / f!.k, f!.h[q]); }
    return v;
  };
  const under = f && indoors(t);
  const group = new THREE.Group(), all: number[] = [], parts: number[][] = [];
  const span = Math.round(TILE / step), v = new THREE.Vector3();
  for (let j0 = 0; j0 < n - 1; j0 += span)
    for (let i0 = 0; i0 < n - 1; i0 += span) {
      const idx: number[] = [];
      const cell = (a: number, b: number, c: number, d: number) => { idx.push(a, b, c, b, d, c); }; // misma diagonal que Town.ground()
      for (let j = j0; j < Math.min(j0 + span, n - 1); j++)
        for (let i = i0; i < Math.min(i0 + span, n - 1); i++) {
          if (under && [0, 1, 2, 3, 4].every((y) => [0, 1, 2, 3, 4].every((x) => under[(j * f!.k + y) * f!.n + i * f!.k + x]))) continue;
          if (!f?.cell[j * (n - 1) + i]) { const a = j * n + i; cell(a, a + 1, a + n, a + n + 1); continue; }
          for (let y = j * f.k; y < (j + 1) * f.k; y++)
            for (let x = i * f.k; x < (i + 1) * f.k; x++) {
              const q = y * f.n + x;
              if (!(under![q] && under![q + 1] && under![q + f.n] && under![q + f.n + 1])) cell(at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1));
            }
        }
      parts.push(idx);
      for (const x of idx) all.push(x);
    }
  const position = new THREE.Float32BufferAttribute(pos, 3), uvs = new THREE.Float32BufferAttribute(uv, 2);
  const normals = new THREE.BufferAttribute(new Float32Array(pos.length), 3);
  const material = grounded(new THREE.MeshLambertMaterial({ map: groundTexture(t, texSize) }));
  // Las normales se calculan con todo el terreno, para que no se noten las juntas.
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', position);
  whole.setAttribute('normal', normals);
  whole.setIndex(all);
  whole.computeVertexNormals();
  for (const idx of parts) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', position);
    g.setAttribute('uv', uvs);
    g.setAttribute('normal', normals);
    g.setIndex(idx);
    const box = new THREE.Box3();
    for (const x of idx) box.expandByPoint(v.fromBufferAttribute(position, x));
    g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); // si no, abarcaría todo el terreno
    g.boundingBox = box;
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

/** Puntos de la malla fina que caen dentro de una casa: ahí el suelo no se ve y no se dibuja. */
function indoors(t: Town) {
  const { k, n } = t.fine!, step = t.step / k, inside = new Uint8Array(n * n);
  for (const b of t.buildings) {
    const r0 = b.rings[0];
    if (LOCALES.some((f) => { for (let i = 0; i < r0.length; i += 2) if (Math.hypot(r0[i] - f.at[0], r0[i + 1] - f.at[1]) < 12) return true; return false; })) continue; // pueden tener la entrada abierta
    let lo = Infinity, hi = -Infinity;
    for (let i = 1; i < r0.length; i += 2) { lo = Math.min(lo, r0[i]); hi = Math.max(hi, r0[i]); }
    for (let y = Math.max(0, Math.ceil((lo + t.half) / step)); y <= Math.min(n - 1, Math.floor((hi + t.half) / step)); y++) {
      const v = y * step - t.half, cuts: number[] = [];
      for (const r of b.rings)
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
          if (r[i + 1] > v !== r[j + 1] > v) cuts.push(((r[j] - r[i]) * (v - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]);
      cuts.sort((p, q) => p - q);
      for (let c = 0; c + 1 < cuts.length; c += 2)
        for (let x = Math.max(0, Math.ceil((cuts[c] + t.half) / step)); x <= Math.min(n - 1, (cuts[c + 1] + t.half) / step); x++) inside[y * n + x] = 1;
    }
  }
  return inside;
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
  // Parques y recintos deportivos, debajo de las calles y sendas que los cruzan.
  for (const p of t.places) {
    if (!['park', 'sports_centre', 'square'].includes(p.k) || p.b || p.xy.length < 6) continue;
    c.fillStyle = p.k === 'park' ? '#7f9152' : '#b8ab95';
    c.beginPath(); path(Float32Array.from(p.xy)); c.closePath(); c.fill();
  }
  // Primero los caminos de tierra; el asfalto y su borde claro van encima.
  for (const [dirt, extra, color] of [[true, 0, '#94774f'], [false, 1.8, '#c3bcae'], [false, 0, '#8b8881']] as const) {
    c.strokeStyle = color;
    for (const r of t.roads) {
      if (isDirt(r) !== dirt || !r.width) continue;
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
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 2.4, 5), crownGeo = new THREE.IcosahedronGeometry(1.6, 1);
  const wood = new THREE.MeshLambertMaterial({ color: '#6b4f38' });
  const leaf = new THREE.MeshLambertMaterial({ color: '#5d7441', flatShading: true });
  leaf.userData.luz = 'hoja';
  const tiles = byTile<number[]>(() => []);
  for (let i = 0; i < t.trees.length / 2; i++) tiles.at(t.trees[i * 2], t.trees[i * 2 + 1]).push(i);
  const g = new THREE.Group(), o = new THREE.Object3D();
  for (const ids of tiles.all()) {
    const trunk = new THREE.InstancedMesh(trunkGeo, wood, ids.length);
    const crown = new THREE.InstancedMesh(crownGeo, leaf, ids.length);
    ids.forEach((i, k) => {
      const e = t.trees[i * 2], m = t.trees[i * 2 + 1], y = t.height(e, m);
      // El modelo base mide 5 m.
      const s = t.treeH[i] ? t.treeH[i] / 5 : 0.8 + rnd(i, 1) * 0.5;
      o.scale.setScalar(s);
      o.rotation.y = rnd(i, 2) * 6;
      o.position.set(e, y + 1.2 * s, -m); o.updateMatrix(); trunk.setMatrixAt(k, o.matrix);
      o.position.y = y + 3.4 * s; o.updateMatrix(); crown.setMatrixAt(k, o.matrix);
    });
    for (const m of [trunk, crown]) { m.castShadow = true; m.computeBoundingSphere(); g.add(m); }
  }
  return g;
}
