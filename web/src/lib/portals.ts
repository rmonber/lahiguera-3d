/** Placas con el número de portal. El número y dónde está el portal son dato (Catastro); la placa, inventada.
 *  Todos los números van en una sola textura y solo se dibujan de cerca. */
import * as THREE from 'three';
import { pulir } from './realismo';

const CELL = 60, RANGE = 70, W = 128, H = 96, COLS = 16; // m, m y px

export function plaques() {
  const list: { e: number; y: number; n: number; nx: number; ny: number; num: string }[] = [];

  function build() {
    const nums = [...new Set(list.map((p) => p.num))];
    const cv = document.createElement('canvas');
    cv.width = W * COLS;
    cv.height = H * Math.max(1, Math.ceil(nums.length / COLS));
    const c = cv.getContext('2d')!;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    nums.forEach((num, i) => {
      const x = (i % COLS) * W, y = Math.floor(i / COLS) * H;
      c.fillStyle = '#f7f3e8';
      c.fillRect(x, y, W, H);
      c.strokeStyle = '#2b4a78';
      c.lineWidth = 8;
      c.strokeRect(x + 8, y + 8, W - 16, H - 16);
      c.fillStyle = '#1d3557';
      c.font = `700 ${num.length > 3 ? 40 : 56}px system-ui, sans-serif`;
      c.fillText(num, x + W / 2, y + H / 2 + 3);
    });
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const material = pulir(new THREE.MeshLambertMaterial({ map }), 'azulejo');
    const cells = new Map<string, typeof list>();
    for (const p of list) {
      const k = `${Math.floor(p.e / CELL)},${Math.floor(p.n / CELL)}`;
      (cells.get(k) ?? cells.set(k, []).get(k)!).push(p);
    }
    const group = new THREE.Group();
    const near = [...cells].map(([k, items]) => {
      const pos: number[] = [], uv: number[] = [], normal: number[] = [];
      for (const p of items) {
        const i = nums.indexOf(p.num), rows = cv.height / H;
        const u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS, v1 = 1 - Math.floor(i / COLS) / rows, v0 = v1 - 1 / rows;
        // Hacia la derecha de quien mira la pared de frente.
        const rx = -p.ny * 0.17, ry = p.nx * 0.17;
        const q = (s: number, h: number) => [p.e + rx * s, p.y + h * 0.128, -(p.n + ry * s)];
        const corners = [[q(-1, -1), u0, v0], [q(1, -1), u1, v0], [q(1, 1), u1, v1], [q(-1, 1), u0, v1]] as const;
        for (const j of [0, 1, 2, 0, 2, 3]) {
          const [xyz, u, v] = corners[j];
          pos.push(...xyz);
          uv.push(u, v);
          normal.push(p.nx, 0, -p.ny);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, material);
      group.add(mesh);
      const [x, y] = k.split(',').map(Number);
      return { e: (x + 0.5) * CELL, n: (y + 0.5) * CELL, mesh };
    });
    function update(e: number, n: number, aerial: boolean) {
      for (const c of near) c.mesh.visible = !aerial && Math.hypot(c.e - e, c.n - n) < RANGE;
    }
    return { group, update };
  }
  return { list, build };
}
