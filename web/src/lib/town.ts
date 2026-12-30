/** Decodifica town.bin y resuelve consultas espaciales (altura, colisión, calle). */
/** Uso según el Catastro, con los números de USES en bake.py. */
export const Use = { Unknown: 0, Home: 1, Industrial: 2, Farm: 3, Public: 4, Shop: 5 } as const;
export type Use = (typeof Use)[keyof typeof Use];
export interface Building {
  rings: Float32Array[]; // [e0,n0,e1,n1,...]; exterior CCW, huecos CW
  floors: number;
  eave: number; // altura de fachada medida con LiDAR (m); 0 = sin dato
  rise: number; // desnivel del tejado (m); 0 = plano
  year: number; // año de construcción según el Catastro (los antiguos, redondeados); 0 = sin dato
  use: Use;
  roof: string; // color de la cubierta en la ortofoto; '' = sin dato
  door: number; // índice global de arista dentro del edificio, -1 si no tiene
  neigh: Uint8Array; // plantas del volumen colindante por arista
  solid?: Float32Array[]; // lo que frena al andar, si no es toda la planta (casas con un túnel)
}
/** `width` 0: contorno de una plaza peatonal (la superficie va en `places`, con k = 'square'). */
export interface Road { pts: Float32Array; width: number; name: string; z?: Float32Array } // z: cota del eje, a distancias iguales
/** Sitio de OSM: `xy` es un punto o un anillo; `b`, si el recinto es un edificio. */
export interface Place { k: string; n?: string; s?: string; b?: number; xy: number[] }
export interface Portal { street: string; num: string; e: number; n: number; nx?: number; ny?: number } // nx, ny: hacia fuera de su pared
export type Surface = 'asfalto' | 'acera' | 'tierra';
/** Camino o senda de tierra: town.bin solo guarda el ancho, y 3 m y 1,5 m son los de `track` y `path` en bake.py. */
export const isDirt = (r: Road) => r.width === 3 || r.width === 1.5;

const TYPES = { i2: Int16Array, u2: Uint16Array, u1: Uint8Array } as const;
const CELL = 20;

/** Malla `k` veces más fina que la del terreno. Solo cuenta donde `cell` (una por cuadro de la gruesa) no es 0. */
export interface Fine { k: number; n: number; h: Float32Array; cell: Uint8Array }

/** Altura en una malla de `n` por lado, en (x, y) cuadros, sobre los triángulos que se dibujan. */
function sample(H: Float32Array, n: number, x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = j * n + i;
  const a = H[k], b = H[k + 1], c = H[k + n], d = H[k + n + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

export class Town {
  buildings: Building[] = [];
  roads: Road[] = [];
  places: Place[];
  portals: Portal[];
  trees: Float32Array;
  treeH: Float32Array; // altura de cada árbol (m); vacío si no vienen del LiDAR
  heights: Float32Array;
  relief: Float32Array; // el terreno medido, antes de asentar las calles
  fine?: Fine; // malla fina por donde pasan las calles (ver rasante.ts)
  olives: Float32Array; // árboles del campo, medidos con LiDAR
  oliveH: Float32Array;
  n: number; step: number; half: number; demo: boolean;
  origin: [number, number]; // EPSG:25830 del punto (0, 0)
  private cells = new Map<number, Building[]>();
  private solids = new Map<number, Building[]>(); // obstáculos que no son casas: coches aparcados

  static async load(url: string) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`No se pudo cargar ${url} (${r.status})`);
    return new Town(await r.arrayBuffer());
  }

  constructor(buf: ArrayBuffer) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, false) !== 0x4c484731) throw new Error('town.bin no válido');
    const len = dv.getUint32(4, true);
    const m = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len)));
    const sec = (k: string) => {
      const [off, count, t] = m.sections[k] as [number, number, keyof typeof TYPES];
      return new TYPES[t](buf, 8 + len + off, count);
    };
    const metres = (k: string) => Float32Array.from(sec(k), (v) => v * m.scale);
    this.n = m.n; this.step = m.step; this.demo = m.demo; this.origin = m.origin;
    this.places = m.places ?? [];
    this.portals = (m.portals?.list ?? []).map(([s, num, e, n]: [number, string, number, number]) =>
      ({ street: m.portals.streets[s], num, e, n }));
    this.half = ((m.n - 1) * m.step) / 2;
    this.heights = metres('terrain');
    this.relief = this.heights.slice();
    this.trees = metres('trees');
    // Secciones opcionales: no existen si se horneó sin LiDAR.
    const dm = (k: string) => (m.sections[k] ? Float32Array.from(sec(k), (v) => v / 10) : new Float32Array());
    this.treeH = dm('treeH');
    this.olives = m.sections.olives ? metres('olives') : new Float32Array();
    this.oliveH = dm('oliveH');
    const eaves = dm('bEave'), rises = dm('bRise');
    const years = m.sections.bYear ? sec('bYear') : [], uses = m.sections.bUse ? sec('bUse') : [];
    const roofs = m.sections.bRoof ? sec('bRoof') : [];

    const [bRings, ringLen, bFloors, bDoor, edgeN] =
      ['bRings', 'ringLen', 'bFloors', 'bDoor', 'edgeN'].map(sec);
    const bXY = metres('bXY');
    for (let b = 0, r = 0, v = 0; b < bRings.length; b++) {
      const rings: Float32Array[] = [];
      const v0 = v;
      for (let k = 0; k < bRings[b]; k++, r++) {
        rings.push(bXY.subarray(v * 2, (v + ringLen[r]) * 2));
        v += ringLen[r];
      }
      const bd = { rings, floors: bFloors[b], eave: eaves[b] || 0, rise: rises[b] || 0, year: years[b] ? 1850 + years[b] : 0, use: (uses[b] || 0) as Use, roof: m.roofs?.[roofs[b]] ?? '', door: bDoor[b], neigh: edgeN.subarray(v0, v) as Uint8Array };
      this.buildings.push(bd);
      this.index(bd);
    }
    const [roadLen, roadW, roadName] = ['roadLen', 'roadW', 'roadName'].map(sec);
    const roadXY = metres('roadXY'), zn = m.sections.roadZn ? sec('roadZn') : [], roadZ = zn.length ? Float32Array.from(sec('roadZ'), (v) => v / 100) : null;
    for (let i = 0, p = 0, q = 0; i < roadLen.length; i++) {
      this.roads.push({
        pts: roadXY.subarray(p * 2, (p + roadLen[i]) * 2), width: roadW[i] / 10,
        name: roadName[i] < 0 ? '' : m.names[roadName[i]], z: roadZ?.subarray(q, q + zn[i]),
      });
      q += zn[i] ?? 0;
      p += roadLen[i];
    }
  }

  private key(e: number, n: number) {
    return Math.floor(e / CELL) * 4096 + Math.floor(n / CELL);
  }

  /** Añade una casa que falta en los datos. */
  addBuilding(b: Building) {
    this.buildings.push(b);
    this.index(b);
  }

  /** Añade un obstáculo (anillo CCW o CW, da igual) que frena igual que una pared. */
  addSolid(ring: Float32Array) {
    this.index({ rings: [ring] } as Building, this.solids);
  }

  private around(e: number, n: number) {
    const k = this.key(e, n);
    return [...(this.cells.get(k) ?? []), ...(this.solids.get(k) ?? [])];
  }

  private index(b: Building, cells = this.cells) {
    const r = b.rings[0];
    let a = Infinity, c = Infinity, d = -Infinity, f = -Infinity;
    for (let i = 0; i < r.length; i += 2) {
      a = Math.min(a, r[i]); d = Math.max(d, r[i]);
      c = Math.min(c, r[i + 1]); f = Math.max(f, r[i + 1]);
    }
    for (let e = Math.floor((a - 1) / CELL); e <= Math.floor((d + 1) / CELL); e++)
      for (let n = Math.floor((c - 1) / CELL); n <= Math.floor((f + 1) / CELL); n++) {
        const k = e * 4096 + n;
        (cells.get(k) ?? cells.set(k, []).get(k)!).push(b);
      }
  }

  /** Suelo modelado a mano (la plaza y sus escaleras), que manda sobre el terreno. */
  floor?: (e: number, n: number) => number | undefined;

  /** Altura de lo que se pisa. */
  height(e: number, n: number) {
    return this.floor?.(e, n) ?? this.ground(e, n);
  }

  /** Altura exacta sobre los mismos triángulos que dibuja la malla del terreno. */
  ground(e: number, n: number) {
    const max = this.n - 1.0001, f = this.fine;
    const x = Math.min(Math.max((e + this.half) / this.step, 0), max);
    const y = Math.min(Math.max((n + this.half) / this.step, 0), max);
    return f?.cell[Math.floor(y) * (this.n - 1) + Math.floor(x)] ? sample(f.h, f.n, x * f.k, y * f.k) : sample(this.heights, this.n, x, y);
  }

  /** Terreno medido, sin asentar las calles. */
  natural(e: number, n: number) {
    const max = this.n - 1.0001;
    return sample(this.relief, this.n, Math.min(Math.max((e + this.half) / this.step, 0), max), Math.min(Math.max((n + this.half) / this.step, 0), max));
  }

  blocked(e: number, n: number, rad = 0.35) {
    if (Math.max(Math.abs(e), Math.abs(n)) > this.half - 10) return true;
    for (const b of this.around(e, n)) {
      let inside = false;
      for (const r of b.solid ?? b.rings)
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
          const ax = r[j], ay = r[j + 1], bx = r[i], by = r[i + 1];
          if (by > n !== ay > n && e < ((ax - bx) * (n - by)) / (ay - by) + bx) inside = !inside;
          if (segDist(e, n, ax, ay, bx, by) < rad) return true;
        }
      if (inside) return true;
    }
    return false;
  }

  /** Aparta el punto de las fachadas cercanas: así se resbala a lo largo de ellas, tengan el ángulo que tengan. */
  slide(e: number, n: number, rad = 0.35): [number, number] {
    for (let pass = 0; pass < 3; pass++)
      for (const b of this.around(e, n))
        for (const r of b.solid ?? b.rings)
          for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
            const ax = r[j], ay = r[j + 1], dx = r[i] - ax, dy = r[i + 1] - ay;
            const t = Math.min(1, Math.max(0, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1)));
            const ox = e - ax - dx * t, oy = n - ay - dy * t, d = Math.hypot(ox, oy);
            if (d > 0 && d < rad) {
              const k = (rad + 0.001 - d) / d;
              e += ox * k; n += oy * k;
            }
          }
    return [e, n];
  }

  /** Qué se pisa, con las mismas medidas con las que se pinta el suelo. */
  surface(e: number, n: number): Surface {
    if (this.places.some((p) => p.k === 'square' && within(e, n, p.xy))) return 'acera';
    let paved = false, dirt = false;
    for (const r of this.roads) {
      const half = r.width / 2;
      for (let i = 2; i < r.pts.length; i += 2) {
        const d = segDist(e, n, r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1]);
        if (d <= half) {
          if (!isDirt(r)) return 'asfalto';
          dirt = true;
        } else if (!isDirt(r) && d <= half + 0.95) paved = true;
      }
    }
    if (paved) return 'acera';
    if (dirt) return 'tierra';
    if (this.places.some((p) => p.k === 'park' && within(e, n, p.xy))) return 'tierra';
    // El suelo está pavimentado hasta 4,5 m de las casas.
    for (let de = -CELL; de <= CELL; de += CELL)
      for (let dn = -CELL; dn <= CELL; dn += CELL)
        for (const b of this.cells.get(this.key(e + de, n + dn)) ?? []) {
          const r = b.rings[0];
          for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
            if (segDist(e, n, r[j], r[j + 1], r[i], r[i + 1]) <= 4.5) return 'acera';
        }
    return 'tierra';
  }

  street(e: number, n: number) {
    let best = 15, name = '';
    const square = this.places.find((p) => p.k === 'square' && p.n && within(e, n, p.xy));
    for (const r of this.roads) {
      if (!r.name) continue;
      for (let i = 2; i < r.pts.length; i += 2) {
        const d = segDist(e, n, r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1]);
        if (d < best && (r.width || !square)) { best = d; name = r.name; }
      }
    }
    return square && best > 3.5 ? square.n! : name;
  }

  /** Salida: el punto de calle con nombre más cercano al centro, mirando a lo largo de ella. */
  spawn(): [e: number, n: number, yaw: number] {
    let best: [number, number, number] = [0, 0, 0], dist = Infinity;
    for (const r of this.roads) {
      if (!r.name) continue;
      for (let i = 2; i < r.pts.length; i += 2) {
        const [ax, ay, bx, by] = r.pts.subarray(i - 2, i + 2);
        const dx = bx - ax, dy = by - ay, steps = Math.ceil(Math.hypot(dx, dy) / 2);
        for (let k = 0; k <= steps; k++) {
          const t = steps ? k / steps : 0, e = ax + dx * t, n = ay + dy * t, d = Math.hypot(e, n);
          if (d < dist && !this.blocked(e, n, 1.5)) { dist = d; best = [e, n, Math.atan2(-dx, dy)]; }
        }
      }
    }
    return best;
  }
}

function within(e: number, n: number, r: number[]) {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > n !== r[j + 1] > n && e < ((r[j] - r[i]) * (n - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
  return hit;
}

function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
