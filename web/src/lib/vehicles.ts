/** Bici, ciclomotor (tipo Derbi Variant) y todoterreno (tipo Santana): modelos y medidas. Sin logotipos. */
import * as THREE from 'three';
import type { Walker } from './controls';
import { merge, type V } from './geo';

export type RideId = 'bici' | 'variant' | 'santana';

export const VEHICLES = {
  bici: {
    name: 'Bicicleta', max: 5.5, boost: 8.5, acc: 2.5, turn: 2.2, rad: 0.35, half: 0.55, chase: 3.8,
    /** Puesto del conductor: cadera (x, alto, z), pies (alto, z desde la cadera), inclinación y brazos. Ojos: x, alto, z. */
    seat: [0, 0.93, 0.18] as V, feet: [0.34, -0.2], lean: -0.35, arm: [1.37, 0.1], eye: [0, 1.62, -0.03] as V,
  },
  variant: {
    name: 'Derbi Variant', max: 10, boost: 13, acc: 3.5, turn: 1.9, rad: 0.4, half: 0.6, chase: 4,
    seat: [0, 0.82, 0.22] as V, feet: [0.36, -0.46], lean: -0.22, arm: [1.34, 0.12], eye: [0, 1.53, 0.02] as V,
  },
  santana: {
    name: 'Santana', max: 12, boost: 18, acc: 3, turn: 1.25, rad: 0.88, half: 1.15, chase: 6.5,
    seat: [-0.38, 0.93, 0.18] as V, feet: [0.62, -0.55], lean: -0.03, arm: [1.4, 0.15], eye: [-0.38, 1.68, 0.08] as V,
  },
};

const black = '#17181a', chrome = '#c3c7cc', iron = '#3a3d42';
const mat = () => Object.assign(new THREE.MeshLambertMaterial({ vertexColors: true }), { userData: { luz: 'chapa' } });
function mesh(geo: THREE.BufferGeometry, parent: THREE.Object3D, m: THREE.Material, pos: V = [0, 0, 0]) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(...pos);
  o.castShadow = true;
  o.frustumCulled = false;
  parent.add(o);
  return o;
}

/** Rueda de radios (dos ruedas) centrada en el origen, girando sobre el eje x. */
function spoked(r: number, tyre: number) {
  const g = merge();
  g.add(new THREE.TorusGeometry(r - tyre, tyre, 8, 24), black, [0, 0, 0], [0, Math.PI / 2, 0]);
  g.add(new THREE.TorusGeometry(r - tyre * 2.1, 0.012, 4, 24), chrome, [0, 0, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    const y = Math.cos(a) * (r - tyre * 2), z = Math.sin(a) * (r - tyre * 2);
    g.rod(chrome, [0, -y, -z], [0, y, z], 0.004, 3);
  }
  g.add(new THREE.CylinderGeometry(0.035, 0.035, 0.11, 8), iron, [0, 0, 0], [0, 0, Math.PI / 2]);
  return g.done();
}

type Model = { group: THREE.Group; wheels: THREE.Mesh[]; radius: number; steer: THREE.Object3D; pedals?: THREE.Object3D };

/** Manillar, horquilla y rueda delantera: todo lo que gira al torcer. */
function front(group: THREE.Group, m: THREE.Material, z: number, r: number, tyre: number, barY: number, barZ: number, paint: string) {
  const steer = new THREE.Group();
  steer.position.set(0, 0, z);
  group.add(steer);
  const g = merge();
  for (const x of [-0.055, 0.055]) g.rod(paint, [x, r, 0], [x * 0.7, r + 0.42, 0.08], 0.018);
  g.rod(iron, [0, r + 0.4, 0.075], [0, barY, barZ - z], 0.022);
  g.rod(chrome, [-0.3, barY + 0.02, barZ - z + 0.02], [0.3, barY + 0.02, barZ - z + 0.02], 0.015);
  for (const x of [-0.27, 0.27]) g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 8), black, [x, barY + 0.02, barZ - z + 0.02], [0, 0, Math.PI / 2]);
  mesh(g.done(), steer, m);
  const wheel = mesh(spoked(r, tyre), steer, m, [0, r, 0]);
  return { steer, wheel };
}

function bike(): Model {
  const group = new THREE.Group(), m = mat(), g = merge(), paint = '#1f6fb2';
  const r = 0.34, rear: V = [0, r, 0.54], bb: V = [0, 0.34, 0.02], seat: V = [0, 0.82, 0.2], head: V = [0, 0.8, -0.34];
  for (const [a, b] of [[bb, seat], [seat, head], [bb, head], [bb, rear], [seat, rear]] as [V, V][]) g.rod(paint, a, b, 0.022, 6);
  g.rod(paint, head, [0, 0.66, -0.38], 0.028, 6);
  g.rod(chrome, seat, [0, 0.89, 0.22], 0.014);
  g.box(black, [0.14, 0.05, 0.27], [0, 0.9, 0.21]);
  g.box(iron, [0.02, 0.14, 0.14], [0.045, 0.34, 0.02], [Math.PI / 4, 0, 0]); // plato
  mesh(g.done(), group, m);
  const rearWheel = mesh(spoked(r, 0.025), group, m, rear);
  const f = front(group, m, -0.54, r, 0.025, 1.02, -0.42, paint);
  const pedals = new THREE.Group();
  pedals.position.set(...bb);
  group.add(pedals);
  const p = merge();
  for (const s of [-1, 1]) {
    p.rod(chrome, [s * 0.07, 0, 0], [s * 0.09, s * 0.16, 0], 0.012);
    p.box(black, [0.09, 0.025, 0.09], [s * 0.12, s * 0.16, 0]);
  }
  mesh(p.done(), pedals, m);
  return { group, wheels: [rearWheel, f.wheel], radius: r, steer: f.steer, pedals };
}

function moped(): Model {
  const group = new THREE.Group(), m = mat(), g = merge(), paint = '#c22b24';
  const r = 0.3, rear: V = [0, r, 0.55];
  // Chasis de paso bajo, depósito, carenado central, sillín largo y portaequipajes.
  g.rod(paint, [0, 0.82, -0.36], [0, 0.34, -0.14], 0.045, 8);
  g.rod(paint, [0, 0.34, -0.14], [0, 0.34, 0.2], 0.045, 8);
  g.wedge(paint, [0.2, 0.3, 0.52], [0, 0.55, 0.28], 0.14, 0.02);
  g.box(black, [0.19, 0.08, 0.56], [0, 0.745, 0.24]);
  g.box(iron, [0.22, 0.2, 0.3], [0, 0.32, 0.14]); // motor
  g.add(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 12), chrome, [0, 0.31, 0.1], [0, 0, Math.PI / 2]);
  g.rod(chrome, [0.12, 0.26, 0.1], [0.13, 0.3, 0.82], 0.035, 8); // escape
  for (const x of [-0.07, 0.07]) {
    g.rod(paint, [x, 0.36, 0.14], [x, r, 0.55], 0.02);
    g.rod(chrome, [x, r, 0.55], [x, 0.68, 0.46], 0.016); // amortiguadores
  }
  g.box(paint, [0.15, 0.035, 0.38], [0, 0.64, 0.6]); // guardabarros
  g.rod(chrome, [-0.09, 0.72, 0.52], [-0.09, 0.76, 0.84], 0.01);
  g.rod(chrome, [0.09, 0.72, 0.52], [0.09, 0.76, 0.84], 0.01);
  g.rod(chrome, [-0.09, 0.76, 0.84], [0.09, 0.76, 0.84], 0.01);
  g.box('#b3261e', [0.09, 0.06, 0.04], [0, 0.62, 0.8]);
  for (const x of [-0.17, 0.17]) g.box(black, [0.1, 0.03, 0.11], [x, 0.29, -0.24]); // estriberas
  g.rod(iron, [-0.17, 0.29, -0.2], [0.17, 0.29, -0.2], 0.015);
  mesh(g.done(), group, m);
  const rearWheel = mesh(spoked(r, 0.038), group, m, rear);
  const f = front(group, m, -0.56, r, 0.038, 1.02, -0.38, paint);
  const l = merge();
  l.add(new THREE.SphereGeometry(0.1, 14, 10), paint, [0, 0.93, 0.17]);
  l.add(new THREE.CylinderGeometry(0.072, 0.072, 0.03, 16), '#fff3c4', [0, 0.93, 0.075], [Math.PI / 2, 0, 0]);
  l.box(paint, [0.14, 0.03, 0.34], [0, 0.65, 0.02]);
  mesh(l.done(), f.steer, m);
  return { group, wheels: [rearWheel, f.wheel], radius: r, steer: f.steer };
}

function jeep(): Model {
  const group = new THREE.Group(), m = mat(), g = merge();
  const paint = '#6f7f5e', roof = '#e9e6da', dark = '#2c302a', glass = '#35434f';
  g.box(dark, [1.1, 0.2, 3.3], [0, 0.55, 0]);
  g.box(dark, [1.5, 0.08, 2.5], [0, 0.62, 0.5]); // suelo
  // Morro: capó, rejilla, faros, aletas planas y parachoques.
  g.box(paint, [0.96, 0.46, 1.02], [0, 0.92, -1.24]);
  g.box(dark, [0.62, 0.34, 0.04], [0, 0.9, -1.77]);
  for (let i = -4; i <= 4; i++) g.box(chrome, [0.018, 0.3, 0.02], [i * 0.066, 0.9, -1.8]);
  for (const s of [-1, 1]) {
    g.box(paint, [0.34, 0.07, 1.02], [s * 0.65, 1.02, -1.24]);
    g.box(paint, [0.34, 0.3, 0.06], [s * 0.65, 0.88, -1.74]);
    g.add(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 14), '#fff3c4', [s * 0.58, 0.9, -1.79], [Math.PI / 2, 0, 0]);
    g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 8), '#e08a1e', [s * 0.74, 0.9, -1.78], [Math.PI / 2, 0, 0]);
    // Puertas y costados hasta la cintura.
    g.box(paint, [0.06, 0.62, 2.5], [s * 0.8, 0.95, 0.5]);
    g.box(dark, [0.07, 0.56, 0.012], [s * 0.8, 0.96, 0.42]);
    g.box(chrome, [0.02, 0.03, 0.12], [s * 0.84, 1.12, 0.26]);
    // Postes y ventanas.
    g.box(paint, [0.05, 0.72, 0.06], [s * 0.78, 1.6, -0.72]);
    g.box(paint, [0.06, 0.72, 0.09], [s * 0.8, 1.6, 0.45]);
    g.box(paint, [0.06, 0.72, 0.1], [s * 0.8, 1.6, 1.7]);
    g.box(paint, [0.05, 0.22, 1.2], [s * 0.8, 1.37, 1.09]);
    g.box(glass, [0.02, 0.42, 1.14], [s * 0.8, 1.69, 1.08]);
    g.box(black, [0.05, 0.1, 0.24], [s * 0.94, 1.36, -0.66]); // retrovisores
    g.rod(black, [s * 0.82, 1.3, -0.72], [s * 0.93, 1.34, -0.66], 0.012);
    for (const z of [-1.22, 1.15]) g.box(dark, [0.22, 0.06, 0.95], [s * 0.76, 0.84, z]);
    g.box('#b3261e', [0.09, 0.16, 0.03], [s * 0.7, 1.05, 1.77]);
  }
  g.box(paint, [1.66, 0.62, 0.06], [0, 0.95, 1.74]);
  g.box(paint, [1.66, 0.72, 0.05], [0, 1.6, 1.74]);
  g.box(glass, [1.1, 0.42, 0.02], [0, 1.68, 1.772]);
  g.box(chrome, [1.7, 0.14, 0.12], [0, 0.66, -1.84]);
  g.box(chrome, [1.6, 0.12, 0.1], [0, 0.62, 1.8]);
  // Parabrisas partido (sin cristal), salpicadero y asientos.
  g.box(paint, [1.62, 0.1, 0.07], [0, 1.24, -0.73]);
  g.box(paint, [1.62, 0.07, 0.06], [0, 1.94, -0.72]);
  g.box(paint, [0.03, 0.7, 0.04], [0, 1.6, -0.73]);
  g.box(dark, [1.5, 0.2, 0.14], [0, 1.1, -0.66]);
  for (const x of [-0.45, -0.3]) g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), '#d9d9d0', [x, 1.19, -0.6], [1.2, 0, 0]);
  g.rod(black, [0.02, 0.66, -0.32], [-0.06, 1.02, -0.26], 0.015); // palanca
  g.add(new THREE.SphereGeometry(0.035, 8, 6), black, [-0.06, 1.03, -0.26]);
  for (const x of [-0.38, 0.38]) {
    g.box('#4a3a2c', [0.52, 0.14, 0.46], [x, 0.8, 0.22]);
    g.box('#4a3a2c', [0.52, 0.5, 0.11], [x, 1.1, 0.5]);
  }
  g.box(roof, [1.68, 0.09, 2.56], [0, 2.0, 0.51]);
  g.add(new THREE.TorusGeometry(0.27, 0.11, 8, 20), black, [0, 1.22, -1.22], [Math.PI / 2, 0, 0]); // rueda de repuesto
  g.add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 14), paint, [0, 1.22, -1.22]);
  mesh(g.done(), group, m);

  const tyre = merge(), r = 0.4;
  tyre.add(new THREE.CylinderGeometry(r, r, 0.26, 18), black, [0, 0, 0], [0, 0, Math.PI / 2]);
  tyre.add(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 12), roof, [0, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 5; i++) tyre.box(dark, [0.3, 0.05, 0.05], [0, Math.cos(i * 1.257) * 0.11, Math.sin(i * 1.257) * 0.11]);
  const geo = tyre.done();
  const wheels = [[-0.74, -1.22], [0.74, -1.22], [-0.74, 1.15], [0.74, 1.15]].map(([x, z]) => mesh(geo, group, m, [x, r, z]));

  // Volante, inclinado hacia el conductor.
  const column = new THREE.Group();
  column.position.set(-0.38, 1.24, -0.4);
  column.rotation.x = -0.45;
  group.add(column);
  const w = merge();
  w.add(new THREE.TorusGeometry(0.21, 0.018, 8, 28), black);
  for (const a of [0, 2.1, -2.1]) w.rod(black, [0, 0, 0], [Math.sin(a) * 0.2, -Math.cos(a) * 0.2, 0], 0.012);
  const steer = mesh(w.done(), column, m);
  return { group, wheels, radius: r, steer };
}

/** El vehículo que se está conduciendo, colocado donde va el paseante. */
export function buildVehicles() {
  const models: Record<RideId, Model> = { bici: bike(), variant: moped(), santana: jeep() };
  const group = new THREE.Group();
  for (const v of Object.values(models)) { v.group.rotation.order = 'YXZ'; v.group.visible = false; group.add(v.group); }
  function update(w: Walker) {
    for (const [id, v] of Object.entries(models)) {
      v.group.visible = w.ride === id;
      if (w.ride !== id) continue;
      v.group.position.set(w.e, w.feet, -w.n);
      v.group.rotation.set(w.tilt, w.heading, w.roll);
      const turned = w.travel / v.radius;
      for (const wheel of v.wheels) wheel.rotation.x = -turned;
      if (id === 'santana') v.steer.rotation.z = -w.steer * 1.6;
      else v.steer.rotation.y = -w.steer * 0.35;
      if (v.pedals) v.pedals.rotation.x = -w.pedal;
    }
  }
  return { group, update };
}

/** Elegir en qué ir: botón «Vehículo» o tecla E (que también sirve para bajarse). */
export function setupGarage(walker: Walker, notify: (text: string) => void) {
  const $ = (id: string) => document.getElementById(id)!;
  const dlg = $('garage') as HTMLDialogElement, button = $('ridebtn');
  function choose(id: RideId | null) {
    dlg.close();
    if (!walker.mount(id)) notify('Aquí no cabe: acércate a una calle');
  }
  function toggle() {
    if (document.querySelector('dialog[open]') || document.body.classList.contains('photo')) return;
    if (walker.ride) return choose(null);
    walker.release();
    document.exitPointerLock?.();
    dlg.showModal();
  }
  for (const b of dlg.querySelectorAll<HTMLButtonElement>('[data-ride]'))
    b.onclick = () => choose(b.dataset.ride as RideId);
  dlg.addEventListener('keydown', (ev) => ev.stopPropagation());
  button.onclick = (ev) => { (ev.currentTarget as HTMLElement).blur(); toggle(); };
  addEventListener('keydown', (ev) => {
    if (ev.code === 'KeyE' && !ev.repeat && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); toggle(); }
  });
  /** Rótulo del botón según se vaya a pie o montado. */
  return () => {
    const label = walker.ride ? 'Bajar' : 'Vehículo';
    if (button.textContent !== label) button.textContent = label;
  };
}
