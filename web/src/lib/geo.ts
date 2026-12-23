/** Une piezas sencillas en una sola geometría, con el color de cada una en los vértices. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type V = [number, number, number];

export function merge() {
  const list: THREE.BufferGeometry[] = [];
  function add(geo: THREE.BufferGeometry, color: string, pos: V = [0, 0, 0], rot: V = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))).translate(...pos);
    const c = new THREE.Color(color), col = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    list.push(g);
  }
  return {
    add,
    /** Caja con la cara de arriba más corta: parabrisas y capós inclinados. `front` y `back` son lo que se mete cada lado. */
    wedge(color: string, size: V, pos: V, front: number, back: number) {
      const g = new THREE.BoxGeometry(...size), p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) > 0) p.setZ(i, p.getZ(i) + (p.getZ(i) < 0 ? front : -back));
      g.computeVertexNormals();
      add(g, color, pos);
    },
    box: (color: string, size: V, pos: V, rot?: V) => add(new THREE.BoxGeometry(...size), color, pos, rot),
    quad: (color: string, w: number, h: number, pos: V, rot?: V) => add(new THREE.PlaneGeometry(w, h), color, pos, rot),
    /** Barra redonda entre dos puntos. */
    rod(color: string, a: V, b: V, r: number, sides = 5) {
      const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A);
      const g = new THREE.CylinderGeometry(r, r, d.length(), sides);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
      add(g, color, A.addScaledVector(d, 0.5).toArray() as V);
    },
    done() {
      const g = mergeGeometries(list)!;
      list.length = 0;
      return g;
    },
  };
}
