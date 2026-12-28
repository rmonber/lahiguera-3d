/** Ambiente: olivos (posiciones del LiDAR), aceras y farolas (colocadas solas a lo largo de las calles). */
import * as THREE from 'three';
import { byTile } from './tiles';
import { isDirt, type Road, type Town } from './town';
import { delante } from './locales';
import { MASK, TEX, skinned } from './textures';

/** Puntos cada `gap` metros de una calle, con la dirección del tramo. */
export function* along(r: Road, gap: number) {
  let left = 0;
  for (let i = 2; i < r.pts.length; i += 2) {
    const ax = r.pts[i - 2], ay = r.pts[i - 1], dx = r.pts[i] - ax, dy = r.pts[i + 1] - ay;
    const len = Math.hypot(dx, dy);
    if (!len) continue;
    for (; left <= len; left += gap)
      yield { e: ax + (dx * left) / len, n: ay + (dy * left) / len, ux: dx / len, uy: dy / len };
    left -= len;
  }
}

/** ¿Cae el punto en la calzada de otra calle? (para no cruzar aceras en las esquinas) */
export function onRoad(t: Town, own: Road, e: number, n: number) {
  return t.roads.some((r) => {
    if (r === own) return false;
    for (let i = 2; i < r.pts.length; i += 2) {
      const ax = r.pts[i - 2], ay = r.pts[i - 1], dx = r.pts[i] - ax, dy = r.pts[i + 1] - ay;
      const k = Math.min(1, Math.max(0, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(e - ax - dx * k, n - ay - dy * k) < r.width / 2 + 0.2) return true;
    }
    return false;
  });
}

function sidewalks(t: Town) {
  const tiles = byTile(() => ({ pos: [] as number[], col: [] as number[], tuv: [] as number[], skin: [] as number[] }));
  const top = new THREE.Color('#b9b2a4'), curb = new THREE.Color('#d6d0c2');
  // La baldosa (canal 2 del suelo) sigue la calle; `uv` va en metros.
  const put = (c: THREE.Color, v: number[][], uv: number[][]) => {
    const { pos, col, tuv, skin } = tiles.at(v[0][0], v[0][2]);
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(v[i][0], v[i][1], -v[i][2]); col.push(c.r, c.g, c.b);
      tuv.push(uv[i][0] / TEX, uv[i][1] / TEX); skin.push(...(c === top ? MASK.piedra : MASK.liso));
    }
  };
  for (const r of t.roads) {
    if (!r.name || isDirt(r)) continue;
    for (const side of [1, -1]) {
      let prev: number[][] | null = null, run = 0;
      for (const p of along(r, 2)) {
        run += 2;
        const at = (off: number, up: number) => {
          const e = p.e - p.uy * off * side, n = p.n + p.ux * off * side;
          return [e, t.height(e, n) + up, n];
        };
        const mid = at(r.width / 2 + 0.45, 0);
        if (t.blocked(mid[0], mid[2], 0.05) || onRoad(t, r, mid[0], mid[2])) { prev = null; continue; }
        const now = [at(r.width / 2, 0), at(r.width / 2, 0.09), at(r.width / 2 + 0.16, 0.09), at(r.width / 2 + 0.95, 0.09)];
        if (prev) {
          // Se ordena según el lado para que las caras miren hacia fuera.
          const face = (c: THREE.Color, a: number, b: number) =>
            side > 0 ? put(c, [prev![a], now[a], now[b], prev![b]], [[run - 2, 0], [run, 0], [run, 0.8], [run - 2, 0.8]])
              : put(c, [now[a], prev![a], prev![b], now[b]], [[run, 0], [run - 2, 0], [run - 2, 0.8], [run, 0.8]]);
          face(curb, 0, 1);
          face(curb, 1, 2);
          face(top, 2, 3);
        }
        prev = now;
      }
    }
  }
  const material = skinned(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true);
  const group = new THREE.Group();
  for (const { pos, col, tuv, skin } of tiles.all()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('tuv', new THREE.Float32BufferAttribute(tuv, 2));
    g.setAttribute('skin', new THREE.Uint8BufferAttribute(skin, 4));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

function lamps(t: Town) {
  const spots: [number, number, number, number][] = []; // este, norte, y hacia la calle
  for (const r of t.roads) {
    if (!r.name || isDirt(r)) continue;
    let side = 1;
    for (const p of along(r, 24)) {
      side = -side;
      for (const off of [r.width / 2 + 0.6, r.width / 2 + 0.2]) {
        const e = p.e - p.uy * off * side, n = p.n + p.ux * off * side;
        if (delante(e, n) || t.blocked(e, n, 0.2) || onRoad(t, r, e, n) || spots.some(([a, b]) => Math.hypot(a - e, b - n) < 12)) continue;
        spots.push([e, n, p.uy * side, -p.ux * side]);
        break;
      }
    }
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!, grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#ffc778');
  grad.addColorStop(0.5, '#6e4a22');
  grad.addColorStop(1, '#000');
  c.fillStyle = grad;
  c.fillRect(0, 0, 64, 64);

  const iron = new THREE.MeshLambertMaterial({ color: '#2f3236' });
  const bulb = new THREE.MeshLambertMaterial({ color: '#d9d4c6', emissive: '#ffc778', emissiveIntensity: 0 });
  const light = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const count = spots.length;
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.07, 3.4, 6), iron, count);
  const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.5), iron, count);
  const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.2, 0.3), bulb, count);
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11), light, count);
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 0, 1), normal = new THREE.Vector3();
  spots.forEach(([e, n, tx, ty], i) => {
    const y = t.height(e, n);
    const set = (m: THREE.InstancedMesh, out: number, h: number) => {
      o.position.set(e + tx * out, y + h, -(n + ty * out));
      o.rotation.set(0, Math.atan2(tx, -ty), 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    };
    set(pole, 0, 1.7);
    set(arm, 0.22, 3.38);
    set(head, 0.48, 3.32);
    // La mancha de luz se inclina como el terreno.
    const ge = e + tx * 1.2, gn = n + ty * 1.2;
    normal.set(t.height(ge - 2, gn) - t.height(ge + 2, gn), 4, t.height(ge, gn + 2) - t.height(ge, gn - 2)).normalize();
    o.position.set(ge, t.height(ge, gn) + 0.16, -gn);
    o.quaternion.setFromUnitVectors(up, normal);
    o.updateMatrix();
    glow.setMatrixAt(i, o.matrix);
  });
  const group = new THREE.Group();
  for (const m of [pole, arm, head, glow]) { m.frustumCulled = false; group.add(m); }
  function night(v: number) {
    bulb.emissiveIntensity = v * 1.8;
    light.opacity = v * 0.55;
    glow.visible = v > 0.05;
  }
  return { group, night };
}

/** Los miles de olivos van en parcelas de 250 m, para no dibujar las que quedan detrás. */
function olives(t: Town, touch: boolean) {
  const tiles = new Map<string, number[]>();
  for (let i = 0; i < t.oliveH.length; i++) {
    const k = `${Math.floor(t.olives[i * 2] / 250)},${Math.floor(t.olives[i * 2 + 1] / 250)}`;
    (tiles.get(k) ?? tiles.set(k, []).get(k)!).push(i);
  }
  // En móvil, copas de 8 caras y sin tronco.
  const crown = touch ? new THREE.OctahedronGeometry(1) : new THREE.IcosahedronGeometry(1, 0);
  const trunk = new THREE.CylinderGeometry(0.1, 0.16, 1, 4, 1, true);
  const leaf = new THREE.MeshLambertMaterial({ color: '#fff', flatShading: true });
  const wood = new THREE.MeshLambertMaterial({ color: '#6b5642' });
  const tones = ['#6f7d52', '#7b885c', '#66744b'].map((c) => new THREE.Color(c));
  const group = new THREE.Group();
  const o = new THREE.Object3D();
  for (const ids of tiles.values()) {
    const tops = new THREE.InstancedMesh(crown, leaf, ids.length);
    const stems = touch ? null : new THREE.InstancedMesh(trunk, wood, ids.length);
    ids.forEach((i, k) => {
      const e = t.olives[i * 2], n = t.olives[i * 2 + 1], y = t.height(e, n), h = t.oliveH[i];
      o.rotation.set(0, i, 0);
      o.position.set(e, y + h * 0.62, -n);
      o.scale.set(h * 0.55, h * 0.4, h * 0.55);
      o.updateMatrix();
      tops.setMatrixAt(k, o.matrix);
      tops.setColorAt(k, tones[i % 3]);
      if (!stems) return;
      o.position.y = y + h * 0.18;
      o.scale.set(1, h * 0.5, 1);
      o.updateMatrix();
      stems.setMatrixAt(k, o.matrix);
    });
    for (const m of [tops, stems]) if (m) { m.computeBoundingSphere(); group.add(m); }
  }
  return group;
}

export function buildAmbient(t: Town, touch: boolean) {
  const lights = lamps(t);
  const group = new THREE.Group();
  group.add(sidewalks(t), lights.group, olives(t, touch));
  return { group, night: lights.night };
}
