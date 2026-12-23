/** El paseante: figura articulada y personalizable.
 *  Ejes propios: x = derecha, y = altura desde los pies, -z = delante. */
import * as THREE from 'three';
import type { Walker } from './controls';
import { prefs } from './prefs';
import { VEHICLES } from './vehicles';

type V = [number, number, number];

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, pos: V = [0, 0, 0], scale?: V) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(...pos);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}
const group = (parent: THREE.Object3D, ...pos: V) => {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
};
const ball = (r: number) => new THREE.SphereGeometry(r, 18, 12);
const pill = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 4, 12);
/** Tronco de miembro que cuelga de su articulación, con las puntas redondeadas. */
function limb(parent: THREE.Object3D, m: THREE.Material, len: number, r0: number, r1: number, y = 0) {
  add(parent, new THREE.CylinderGeometry(r0, r1, len, 16, 1, true), m, [0, y - len / 2, 0]);
  add(parent, ball(r0), m, [0, y, 0]);
  add(parent, ball(r1), m, [0, y - len, 0]);
}
/** Superficie de revolución a partir de pares [radio, altura]. */
const turned = (profile: [number, number][]) =>
  new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28);

export function buildBody() {
  const lambert = () => new THREE.MeshLambertMaterial();
  const skin = lambert(), shirt = lambert(), pants = lambert(), shoes = lambert(), hair = lambert();
  const sole = new THREE.MeshLambertMaterial({ color: '#e8e4da' });
  const dark = new THREE.MeshLambertMaterial({ color: '#231a16' });
  const white = new THREE.MeshLambertMaterial({ color: '#f4f1ea' });
  const lips = new THREE.MeshLambertMaterial({ color: '#9c5a52' });
  const belt = new THREE.MeshLambertMaterial({ color: '#2a2421' });

  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  // De cintura para arriba gira sobre la cadera (para inclinarse sobre el manillar).
  const waist = group(root, 0, 0.91, 0), upper = group(waist, 0, -0.91, 0);

  // Tronco: cadera, camiseta y cuello.
  const torso = group(upper, 0, 0, 0);
  add(torso, turned([[0, 0.82], [0.1, 0.845], [0.145, 0.91], [0.132, 1.0]]), pants, [0, 0, 0], [1.12, 1, 0.74]);
  add(torso, turned([[0.131, 0.985], [0.131, 1.015]]), belt, [0, 0, 0], [1.13, 1, 0.75]);
  const chest = group(torso, 0, 0, 0);
  add(chest, turned([[0.128, 0.99], [0.126, 1.06], [0.15, 1.2], [0.172, 1.31], [0.178, 1.38], [0.155, 1.43], [0.1, 1.465], [0.05, 1.48]]),
    shirt, [0, 0, 0], [1.12, 1, 0.68]);
  for (const side of [-1, 1]) add(chest, ball(0.062), shirt, [side * 0.163, 1.375, 0], [1.05, 0.85, 0.95]);

  // Cabeza: cuello, cara y pelo. En primera persona solo da sombra.
  const head = group(upper, 0, 0, 0);
  add(head, new THREE.CylinderGeometry(0.047, 0.055, 0.11, 16), skin, [0, 1.505, 0]);
  add(head, ball(0.11), skin, [0, 1.65, 0], [0.92, 1.08, 0.98]);
  for (const side of [-1, 1]) {
    add(head, ball(0.026), skin, [side * 0.103, 1.645, 0.005], [0.5, 1, 0.8]); // orejas
    add(head, ball(0.017), white, [side * 0.036, 1.665, -0.097], [1.2, 0.8, 0.6]);
    add(head, ball(0.0085), dark, [side * 0.036, 1.665, -0.108]);
    add(head, pill(0.006, 0.028), hair, [side * 0.038, 1.694, -0.103]).rotation.z = Math.PI / 2 + side * 0.08;
  }
  add(head, ball(0.017), skin, [0, 1.638, -0.108], [0.85, 1.2, 1]);
  add(head, pill(0.006, 0.032), lips, [0, 1.598, -0.097]).rotation.z = Math.PI / 2;

  const cap = (parent: THREE.Object3D, m: THREE.Material, r: number, cover: number, tilt: number) => {
    const c = add(parent, new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI * cover), m, [0, 1.655, 0.004], [0.95, 1.07, 1]);
    c.rotation.x = tilt;
    return c;
  };
  const styles: Record<string, THREE.Group> = {};
  for (const id of ['corto', 'largo', 'coleta', 'calvo', 'gorra']) styles[id] = group(head, 0, 0, 0);
  cap(styles.corto, hair, 0.119, 0.52, 0.5);
  cap(styles.largo, hair, 0.122, 0.55, 0.55);
  add(styles.largo, pill(0.075, 0.14), hair, [0, 1.56, 0.062], [1.45, 1, 0.65]);
  cap(styles.coleta, hair, 0.119, 0.52, 0.5);
  add(styles.coleta, ball(0.035), hair, [0, 1.68, 0.115]);
  add(styles.coleta, pill(0.036, 0.15), hair, [0, 1.57, 0.14]).rotation.x = -0.25;
  cap(styles.gorra, hair, 0.117, 0.55, 0.6);
  cap(styles.gorra, shirt, 0.123, 0.4, 0.12);
  add(styles.gorra, new THREE.CylinderGeometry(0.075, 0.075, 0.012, 20, 1, false, Math.PI / 2, Math.PI), shirt, [0, 1.712, -0.092], [1, 1, 1.15]);

  const limbs = [-1, 1].map((side) => {
    const hip = group(root, side * 0.088, 0.91, 0);
    limb(hip, pants, 0.43, 0.09, 0.066);
    const knee = group(hip, 0, -0.43, 0);
    limb(knee, pants, 0.4, 0.066, 0.052);
    const foot = group(knee, 0, -0.43, 0);
    add(foot, pill(0.052, 0.13), shoes, [0, -0.005, -0.045], [1.05, 1, 0.8]).rotation.x = Math.PI / 2;
    add(foot, pill(0.054, 0.135), sole, [0, -0.033, -0.047], [1.08, 1, 0.3]).rotation.x = Math.PI / 2;

    const shoulder = group(upper, side * 0.208, 1.362, 0);
    limb(shoulder, skin, 0.29, 0.048, 0.042);
    limb(shoulder, shirt, 0.15, 0.054, 0.052); // manga corta
    const elbow = group(shoulder, 0, -0.29, 0);
    limb(elbow, skin, 0.25, 0.043, 0.031);
    const hand = group(elbow, 0, -0.25, 0);
    add(hand, pill(0.025, 0.045), skin, [0, -0.045, 0], [0.7, 1, 1.25]);
    add(hand, pill(0.011, 0.032), skin, [-side * 0.01, -0.04, -0.036]).rotation.x = 0.6;
    return { side, hip, knee, foot, shoulder, elbow };
  });

  // En primera persona la cabeza no se dibuja (ahí va la cámara), pero sí da sombra.
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const headParts: [THREE.Mesh, THREE.Material][] = [];
  head.traverse((o) => { if (o instanceof THREE.Mesh) headParts.push([o, o.material as THREE.Material]); });

  // Nombre flotando sobre la cabeza.
  const tagCanvas = document.createElement('canvas');
  tagCanvas.width = 512;
  tagCanvas.height = 96;
  const tagTexture = new THREE.CanvasTexture(tagCanvas);
  tagTexture.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTexture, fog: false }));
  tag.position.set(0, 1.95, 0);
  tag.scale.set(0.8, 0.15, 1);
  root.add(tag);

  let written = '';
  function dress() {
    skin.color.set(prefs.skin);
    shirt.color.set(prefs.shirt);
    pants.color.set(prefs.pants);
    shoes.color.set(prefs.shoes);
    hair.color.set(prefs.hair);
    for (const [id, g] of Object.entries(styles)) g.visible = id === prefs.style;
    const name = prefs.name.trim().slice(0, 18);
    if (name === written) return;
    written = name;
    const c = tagCanvas.getContext('2d')!;
    c.clearRect(0, 0, 512, 96);
    if (name) {
      c.font = '600 52px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const w = Math.min(500, c.measureText(name).width + 48);
      c.fillStyle = '#1f2933cc';
      c.beginPath();
      c.roundRect(256 - w / 2, 8, w, 80, 24);
      c.fill();
      c.fillStyle = '#fff';
      c.fillText(name, 256, 50, 470);
    }
    tagTexture.needsUpdate = true;
  }
  dress();

  let t = 0, outside: boolean | null = null;
  /** Postura al volante: las piernas buscan los pies (pedales o estriberas) y los brazos, el manillar. */
  function sit(w: Walker, ride: (typeof VEHICLES)[keyof typeof VEHICLES]) {
    // Desde los ojos el tronco va atrás, para no mirar por dentro del cuello de la camiseta.
    torso.position.z = prefs.third ? 0 : 0.14;
    torso.rotation.y = 0;
    for (const l of limbs) {
      let [footY, footZ] = ride.feet;
      if (w.ride === 'bici') {
        const a = w.pedal + (l.side > 0 ? Math.PI : 0);
        footY += Math.cos(a) * 0.16; footZ += Math.sin(a) * 0.16;
      }
      // Dos huesos de 43 cm: ángulos de cadera y rodilla para que el pie llegue a su sitio.
      const down = ride.seat[1] - footY - 0.05, ahead = -footZ;
      const d = Math.min(0.855, Math.hypot(down, ahead)), bend = Math.acos(d / 0.86);
      l.hip.position.z = 0;
      l.hip.rotation.x = Math.atan2(ahead, down) + bend;
      l.knee.rotation.x = -2 * bend;
      l.foot.rotation.x = -(l.hip.rotation.x + l.knee.rotation.x);
      l.shoulder.position.z = 0;
      l.shoulder.rotation.set(ride.arm[0] + l.side * w.steer * 0.12, 0, -l.side * 0.03);
      l.elbow.rotation.x = ride.arm[1];
    }
  }
  function update(w: Walker, dt: number) {
    const seen = prefs.third || w.editing;
    // Muy pegada a una pared, la cámara quedaría dentro del personaje.
    root.visible = w.editing || (!w.aerial && !(prefs.third && w.distance < 0.7));
    const ride = w.ride && !w.editing ? VEHICLES[w.ride] : null;
    if (ride) {
      // Sentado en su puesto, mirando hacia donde va el vehículo.
      const [x, up, z] = ride.seat, c = Math.cos(w.heading), s = Math.sin(w.heading);
      root.position.set(w.e + c * x + s * z, w.feet + up - 0.91 - z * Math.sin(w.tilt), -(w.n + s * x - c * z));
      root.rotation.set(w.tilt, w.heading, w.roll);
    } else {
      root.position.set(w.e, w.feet, -w.n);
      root.rotation.set(0, w.yaw, 0);
    }
    waist.rotation.x = ride ? ride.lean : 0;
    if (seen !== outside) {
      outside = seen;
      for (const [mesh, m] of headParts) mesh.material = seen ? m : ghost;
      // Visto desde los ojos, el tronco va algo atrás y más bajo para no tapar la vista.
      torso.position.z = seen ? 0 : 0.2;
      chest.scale.y = seen ? 1 : 0.94;
      chest.position.y = seen ? 0 : 0.06;
    }
    tag.visible = seen && !!written && !ride;
    if (ride) return sit(w, ride);
    t += dt;
    const g = w.gait; // 0 parado, 1 andando, >1 corriendo
    const up = Math.min(1, w.air * 3); // en el aire se encogen las piernas
    const move = Math.min(1, g) * (1 - up), run = Math.min(1, Math.max(0, g - 1) / 1.2);
    const lead = seen ? 0 : 0.16; // muslos algo adelantados: se ven al mirar abajo
    torso.rotation.y = Math.sin(w.stride) * move * 0.08;
    for (const l of limbs) {
      const p = w.stride + (l.side > 0 ? Math.PI : 0);
      l.hip.position.z = seen ? 0 : 0.13;
      l.hip.rotation.x = lead + up * 0.55 + Math.sin(p) * move * (0.45 + 0.3 * run);
      l.knee.rotation.x = -(lead * 1.25 + up * 0.9 + Math.max(0, Math.cos(p)) * move * (0.7 + 0.8 * run));
      l.foot.rotation.x = -(l.hip.rotation.x + l.knee.rotation.x) * 0.7; // la suela casi plana
      l.shoulder.position.z = seen ? 0 : 0.2 - 0.14 * run;
      l.shoulder.rotation.set(
        -Math.sin(p) * move * (0.4 + 0.45 * run) + 0.35 * run + up * 0.5 + Math.sin(t * 1.6) * 0.015, 0, l.side * 0.085);
      l.elbow.rotation.x = 0.16 + 0.2 * move + 1.25 * run;
    }
  }
  return { group: root, update, dress };
}
