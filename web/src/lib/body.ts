/** Cuerpo en primera persona: torso, brazos y piernas sencillos que se mueven al andar.
 *  Ejes propios: x = derecha, y = altura desde los pies, -z = delante. No tiene cabeza (ahí va la cámara). */
import * as THREE from 'three';
import type { Walker } from './controls';

const mat = (color: string) => new THREE.MeshLambertMaterial({ color });

function part(geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

/** Hueso que cuelga de su articulación: se gira el grupo. */
function bone(parent: THREE.Object3D, m: THREE.Material, len: number, r0: number, r1: number, x: number, y: number, z: number, cap = true) {
  const joint = new THREE.Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  part(new THREE.CylinderGeometry(r0, r1, len, 10), m, joint, 0, -len / 2, 0);
  if (cap) part(new THREE.SphereGeometry(r0, 10, 6), m, joint, 0, 0, 0);
  return joint;
}

export function buildBody() {
  const group = new THREE.Group();
  const shirt = mat('#3f6f8f'), jeans = mat('#2f3d57'), skin = mat('#c99476'), shoe = mat('#2b2320'), sole = mat('#d9d4cb');

  const chest = part(new THREE.CapsuleGeometry(0.13, 0.24, 4, 14), shirt, group, 0, 1.16, 0.25);
  chest.scale.set(1.25, 1, 0.65);
  part(new THREE.CylinderGeometry(0.15, 0.145, 0.14, 14), jeans, group, 0, 0.9, 0.15).scale.set(1.1, 1, 0.55);
  // La cabeza no se dibuja, pero sí da sombra.
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  part(new THREE.SphereGeometry(0.11, 10, 8), ghost, group, 0, 1.66, 0.1);

  const limbs = [-1, 1].map((side) => {
    const hip = bone(group, jeans, 0.43, 0.075, 0.062, side * 0.095, 0.9, 0.14, false);
    const knee = bone(hip, jeans, 0.43, 0.062, 0.048, 0, -0.45, 0);
    part(new THREE.BoxGeometry(0.11, 0.07, 0.26), shoe, knee, 0, -0.435, -0.065);
    part(new THREE.BoxGeometry(0.115, 0.025, 0.27), sole, knee, 0, -0.475, -0.065);
    const shoulder = bone(group, shirt, 0.3, 0.058, 0.046, side * 0.25, 1.38, 0.22);
    shoulder.rotation.z = side * 0.08;
    const elbow = bone(shoulder, skin, 0.27, 0.042, 0.03, 0, -0.3, 0);
    part(new THREE.SphereGeometry(0.035, 10, 8), skin, elbow, 0, -0.3, 0).scale.set(0.7, 1.25, 1);
    part(new THREE.CapsuleGeometry(0.012, 0.04, 3, 6), skin, elbow, -side * 0.028, -0.29, -0.028).rotation.x = 0.7;
    return { side, hip, knee, shoulder, elbow };
  });

  let t = 0;
  function update(w: Walker, dt: number) {
    group.visible = !w.aerial;
    group.position.set(w.e, w.feet, -w.n);
    group.rotation.y = w.yaw;
    t += dt;
    const g = w.gait; // 0 parado, 1 andando, >1 corriendo
    const up = Math.min(1, w.air * 3); // en el aire se encogen las piernas
    const move = Math.min(1, g) * (1 - up), run = Math.min(1, Math.max(0, g - 1) / 1.2);
    for (const l of limbs) {
      const p = w.stride + (l.side > 0 ? Math.PI : 0);
      l.hip.rotation.x = 0.16 + up * 0.55 + Math.sin(p) * move * (0.45 + 0.3 * run);
      l.knee.rotation.x = -(0.2 + up * 0.9 + Math.max(0, Math.cos(p)) * move * (0.7 + 0.8 * run));
      l.shoulder.position.z = 0.22 - 0.16 * run; // corriendo, los brazos suben y asoman
      l.shoulder.rotation.x = -Math.sin(p) * move * (0.4 + 0.45 * run) + 0.4 * run + Math.sin(t * 1.6) * 0.015;
      l.shoulder.rotation.x += up * 0.5;
      l.elbow.rotation.x = 0.2 + 0.15 * move + 1.3 * run;
    }
  }
  return { group, update };
}
