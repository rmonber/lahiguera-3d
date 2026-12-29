/** Vida en las calles: coches aparcados, gatos, golondrinas y humo de chimeneas. Todo es ambiente, no dato. */
import * as THREE from 'three';
import { along, onRoad } from './ambient';
import { merge } from './geo';
import { prefs } from './prefs';
import { byTile } from './tiles';
import { isDirt, type Town } from './town';
import { delante } from './locales';

const rnd = (i: number, k = 0) => {
  const s = Math.sin(i * 91.7 + k * 217.3) * 24634.6345;
  return s - Math.floor(s);
};

/** Turismo de 3,8 m mirando a -z; lo blanco se tiñe con el color de cada coche. */
function carGeometry() {
  const g = merge(), body = '#ffffff', glass = '#3d4b57', black = '#161616';
  g.box(body, [1.62, 0.5, 3.8], [0, 0.57, 0]);
  g.wedge(glass, [1.48, 0.46, 2.3], [0, 1.05, 0.3], 0.55, 0.32);
  g.wedge(body, [1.5, 0.07, 1.43], [0, 1.31, 0.415], 0.04, 0.04);
  for (const x of [-0.73, 0.73]) g.box(body, [0.04, 0.46, 0.09], [x, 1.05, 0.4]);
  for (const x of [-0.75, 0.75])
    for (const z of [-1.22, 1.22]) {
      g.add(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 12), black, [x, 0.31, z], [0, 0, Math.PI / 2]);
      g.add(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 8), '#b9bcc0', [x, 0.31, z], [0, 0, Math.PI / 2]);
    }
  for (const x of [-0.55, 0.55]) {
    g.box('#fff6cf', [0.3, 0.13, 0.03], [x, 0.66, -1.91]);
    g.box('#b3261e', [0.3, 0.13, 0.03], [x, 0.66, 1.91]);
  }
  return g.done();
}

const PASS = 4.6; // m libres junto a un coche aparcado; las calles más estrechas se quedan sin coches

function parked(t: Town) {
  const colors = ['#e8e8e6', '#e8e8e6', '#b9bdc2', '#5b6066', '#1f2328', '#8c2f2a', '#2c4a72', '#d9d2bd'];
  const [se, sn] = t.spawn();
  const spots: { e: number; n: number; yaw: number; i: number }[] = [];
  let i = 0;
  for (const r of t.roads) {
    if (!r.name || isDirt(r) || r.width < 5) continue;
    for (const p of along(r, 7)) {
      i++;
      if (rnd(i, 1) > 0.075) continue;
      const side = rnd(i, 2) < 0.5 ? 1 : -1, off = r.width / 2 - 0.85;
      const e = p.e - p.uy * off * side, n = p.n + p.ux * off * side;
      // Las cuatro esquinas y el centro, libres de fachadas; lejos de otros coches, de cruces y de la salida.
      const corners = [[0, 0], [1.9, 0.82], [1.9, -0.82], [-1.9, 0.82], [-1.9, -0.82]]
        .map(([f, s]) => [e + p.ux * f - p.uy * s, n + p.uy * f + p.ux * s]);
      if (delante(e, n) || corners.some(([a, b]) => t.blocked(a, b, 0.15) || onRoad(t, r, a, b))) continue;
      if (Math.hypot(e - se, n - sn) < 9 || spots.some((s) => Math.hypot(s.e - e, s.n - n) < 6.5)) continue;
      // Del costado del coche a la pared (o al coche) de enfrente, también un poco por delante y por detrás.
      const free = (f: number) => {
        for (let d = 0.2; d < PASS; d += 0.15) {
          const k = off - 0.82 - d;
          if (t.blocked(p.e + p.ux * f - p.uy * k * side, p.n + p.uy * f + p.ux * k * side, 0.05)) return false;
        }
        return true;
      };
      if (![-4, -1.9, 0, 1.9, 4].every(free)) continue;
      // Aparcado en el sentido de su lado.
      spots.push({ e, n, yaw: Math.atan2(-p.ux * -side, p.uy * -side), i });
      t.addSolid(new Float32Array([1, 2, 4, 3].flatMap((k) => corners[k])));
    }
  }
  const tiles = byTile<typeof spots>(() => []);
  for (const s of spots) tiles.at(s.e, s.n).push(s);
  const geo = carGeometry(), mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.userData.luz = 'chapa';
  const group = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color();
  o.rotation.order = 'YXZ';
  for (const list of tiles.all()) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((s, k) => {
      const fe = -Math.sin(s.yaw), fn = Math.cos(s.yaw);
      const front = t.height(s.e + fe * 1.3, s.n + fn * 1.3), back = t.height(s.e - fe * 1.3, s.n - fn * 1.3);
      o.position.set(s.e, (front + back) / 2, -s.n);
      o.rotation.set(Math.atan2(front - back, 2.6), s.yaw, 0);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
      im.setColorAt(k, c.set(colors[Math.floor(rnd(s.i, 3) * colors.length)]));
    });
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    group.add(im);
  }
  return { group, count: spots.length };
}

/** Gato sentado o andando, mirando a -z. */
function catGeometry() {
  const g = merge(), fur = '#ffffff';
  g.add(new THREE.CapsuleGeometry(0.09, 0.22, 3, 8), fur, [0, 0.2, 0], [Math.PI / 2, 0, 0]);
  g.add(new THREE.SphereGeometry(0.085, 10, 8), fur, [0, 0.31, -0.19]);
  for (const x of [-0.048, 0.048]) {
    g.add(new THREE.ConeGeometry(0.03, 0.07, 4), fur, [x, 0.4, -0.19]);
    g.add(new THREE.SphereGeometry(0.012, 6, 4), '#c8d44a', [x * 0.7, 0.33, -0.265]);
    for (const z of [-0.11, 0.11]) g.rod(fur, [x, 0, z], [x, 0.18, z], 0.024);
  }
  g.rod(fur, [0, 0.23, 0.18], [0, 0.36, 0.3], 0.022);
  g.rod(fur, [0, 0.36, 0.3], [0, 0.48, 0.3], 0.02);
  return g.done();
}

function cats(t: Town) {
  const coats = ['#2b2b2e', '#d98b3a', '#8a8580', '#ece7dc', '#6a4b34'];
  const geo = catGeometry(), group = new THREE.Group();
  const list: { m: THREE.Mesh; e: number; n: number; yaw: number; run: number }[] = [];
  let i = 0;
  for (const r of t.roads) {
    if (!r.name || isDirt(r)) continue;
    for (const p of along(r, 19)) {
      i++;
      if (rnd(i, 4) > 0.12 || list.length >= 30) continue;
      const side = rnd(i, 5) < 0.5 ? 1 : -1, off = r.width / 2 + 0.35;
      const e = p.e - p.uy * off * side, n = p.n + p.ux * off * side;
      if (t.blocked(e, n, 0.3)) continue;
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, color: coats[i % coats.length] }));
      m.castShadow = true;
      group.add(m);
      list.push({ m, e, n, yaw: rnd(i, 6) * 6.28, run: 0 });
    }
  }
  function update(dt: number, e: number, n: number, time: number) {
    for (const [k, c] of list.entries()) {
      const d = Math.hypot(c.e - e, c.n - n);
      c.m.visible = d < 70;
      if (!c.m.visible) continue;
      // Si te acercas, huye hacia donde pueda.
      if (d < 3 && c.run <= 0) {
        const away = Math.atan2(-(c.e - e), c.n - n);
        for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) {
          const a = away + turn;
          if (t.blocked(c.e - Math.sin(a) * 1.5, c.n + Math.cos(a) * 1.5, 0.2)) continue;
          c.yaw = a;
          c.run = 1.4;
          break;
        }
      }
      let hop = 0;
      if (c.run > 0) {
        c.run -= dt;
        const ne = c.e - Math.sin(c.yaw) * 4 * dt, nn = c.n + Math.cos(c.yaw) * 4 * dt;
        if (t.blocked(ne, nn, 0.2)) c.run = 0;
        else { c.e = ne; c.n = nn; hop = Math.abs(Math.sin(time * 12)) * 0.08; }
      }
      c.m.position.set(c.e, t.height(c.e, c.n) + hop + 0.02, -c.n);
      // Quieto, mira a un lado y a otro.
      c.m.rotation.y = c.yaw + (c.run > 0 ? 0 : Math.sin(time * 0.3 + k) * 0.25);
    }
  }
  return { group, update, list };
}

function swallows() {
  const g = merge(), dark = '#16202e';
  const tri = (pts: number[], color: string) => {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    b.computeVertexNormals();
    g.add(b, color);
  };
  tri([0, 0, -0.14, -0.04, 0, 0.04, 0.04, 0, 0.04], dark); // cuerpo
  tri([0, 0, -0.03, -0.24, 0, 0.07, 0, 0, 0.04], dark); // alas
  tri([0, 0, -0.03, 0, 0, 0.04, 0.24, 0, 0.07], dark);
  for (const s of [-1, 1]) tri([0, 0, 0.03, s * 0.015, 0, 0.05, s * 0.075, 0, 0.18], dark); // cola en horquilla
  const COUNT = 60;
  const mesh = new THREE.InstancedMesh(g.done(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), COUNT);
  mesh.frustumCulled = false;
  const o = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  let ae = 0, an = 0, first = true;
  /** Vuelan en círculos irregulares; la bandada va siguiendo, despacio, al paseante. */
  function update(dt: number, time: number, e0: number, n0: number, ground: (e: number, n: number) => number) {
    const soft = first ? 1 : Math.min(1, dt * 0.15);
    first = false;
    ae += (e0 - ae) * soft; an += (n0 - an) * soft;
    const base = ground(ae, an);
    for (let i = 0; i < COUNT; i++) {
      const R = 8 + rnd(i, 7) * 30, w = (0.25 + rnd(i, 8) * 0.3) * (i % 3 ? 1 : -1), a = time * w + rnd(i, 9) * 6.28;
      const ce = ae + (rnd(i, 10) - 0.5) * 100, cn = an + (rnd(i, 11) - 0.5) * 100;
      const r = R * (1 + 0.3 * Math.sin(a * 2.3 + i));
      const e = ce + Math.cos(a) * r, n = cn + Math.sin(a) * r;
      o.position.set(e, base + 9 + rnd(i, 12) * 13 + Math.sin(time * 1.7 + i) * 2.5, -n);
      o.rotation.set(Math.cos(time * 1.7 + i) * 0.2, a + (w > 0 ? 0 : Math.PI), -0.5 * Math.sign(w));
      o.scale.set(1.5 * (1 + 0.25 * Math.sin(time * 14 + i * 3)), 1.5, 1.5); // aleteo
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}

/** Chimeneas en algunos tejados y, cuando hace frío, su humo. */
function chimneys(t: Town) {
  const spots: [number, number, number][] = []; // este, altura de la boca, norte
  t.buildings.forEach((b, id) => {
    if (rnd(id, 13) > 0.22) return;
    const r = b.rings[0];
    let e = 0, n = 0;
    for (let i = 0; i < r.length; i += 2) { e += r[i]; n += r[i + 1]; }
    e /= r.length / 2; n /= r.length / 2;
    // Hacia una esquina, para que no quede en la cumbrera.
    e += (r[0] - e) * 0.45; n += (r[1] - n) * 0.45;
    let sum = 0;
    for (let i = 0; i < r.length; i += 2) sum += t.height(r[i], r[i + 1]);
    spots.push([e, sum / (r.length / 2) + (b.eave || b.floors * 3) + (b.rise || 1) * 0.6 + 0.9, n]);
  });
  const g = merge();
  g.box('#e8e2d5', [0.45, 1.3, 0.45], [0, -0.65, 0]);
  g.box('#8f5138', [0.62, 0.1, 0.62], [0, 0.06, 0]);
  const stacks = new THREE.InstancedMesh(g.done(), new THREE.MeshLambertMaterial({ vertexColors: true }), spots.length);
  const o = new THREE.Object3D();
  spots.forEach(([e, y, n], i) => { o.position.set(e, y, -n); o.updateMatrix(); stacks.setMatrixAt(i, o.matrix); });
  stacks.frustumCulled = false;

  const PUFFS = 9;
  const pos: number[] = [], phase: number[] = [];
  spots.forEach(([e, y, n], i) => {
    if (i % 3 === 2) return; // no todas las lumbres están encendidas
    for (let k = 0; k < PUFFS; k++) { pos.push(e, y + 0.15, -n); phase.push(k / PUFFS + rnd(i, 14)); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 1));
  const uniforms = { time: { value: 0 }, wind: { value: new THREE.Vector2() }, size: { value: 600 }, light: { value: 1 } };
  const smoke = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      attribute float phase; uniform float time; uniform vec2 wind; uniform float size; varying float a;
      void main() {
        float k = fract(phase + time * 0.12);
        vec3 p = position + vec3(wind.x * k * k * 2.2 + sin(phase * 40.0 + time) * 0.25 * k, k * 3.6,
          wind.y * k * k * 2.2 + cos(phase * 31.0 + time) * 0.25 * k);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(size * (0.25 + k * 1.1) / -mv.z, 120.0);
        a = (1.0 - k) * smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(90.0, 160.0, -mv.z));
      }`,
    fragmentShader: `
      uniform float light; varying float a;
      void main() {
        float d = 1.0 - smoothstep(0.15, 0.5, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vec3(0.72, 0.72, 0.75) * light, d * a * 0.75);
      }`,
  }));
  smoke.frustumCulled = false;
  return { stacks, smoke, uniforms };
}

/** Qué estación se pinta: la de la fecha, o la elegida en el menú. */
function season() {
  const month = new Date().getMonth() + 1;
  return prefs.season === 'verano' ? { warm: true, cold: false }
    : prefs.season === 'invierno' ? { warm: false, cold: true }
      : { warm: month >= 3 && month <= 9, cold: month >= 11 || month <= 3 };
}

export function buildLife(t: Town) {
  const cars = parked(t), felines = cats(t), birds = swallows(), fires = chimneys(t);
  const group = new THREE.Group();
  group.add(cars.group, felines.group, birds.mesh, fires.stacks, fires.smoke);
  let time = 0;
  function update(dt: number, e: number, n: number, night: number, rain: number, wind: [number, number], height: number) {
    time += dt;
    felines.update(dt, e, n, time);
    const s = season();
    birds.mesh.visible = s.warm && night < 0.6 && rain === 0;
    if (birds.mesh.visible) birds.update(dt, time, e, n, (a, b) => t.height(a, b));
    fires.smoke.visible = s.cold;
    fires.uniforms.time.value = time;
    fires.uniforms.wind.value.set(wind[0], wind[1]);
    fires.uniforms.size.value = height * 0.7;
    fires.uniforms.light.value = 1 - night * 0.75;
  }
  return { group, update, cats: felines.list, carCount: cars.count };
}
