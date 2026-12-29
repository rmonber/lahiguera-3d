/** Fachadas modeladas a mano (src/privado, fuera de git). Si la carpeta está, se incluyen en la web. */
import type * as THREE from 'three';
import { enAmargura, FACHADAS } from './amargura';
import { coviran } from './coviran';
import { farmacia } from './farmacia';
import type { Town } from './town';

export interface Fachada {
  at: [e: number, n: number]; // punto medio de la pared que sustituye
  top?(height: Town['height']): number; // cota del alero, si no vale la del LiDAR
  build(w: { a: [number, number]; c: [number, number]; bot: number; top: number; height: Town['height'] }): THREE.Object3D;
  night?(k: number): void; // sus luces, de 0 (día) a 1
}
// Las de src/privado, hechas con fotos del mantenedor, van primero: mandan sobre las demás.
export const LOCALES: Fachada[] = [
  ...Object.values(import.meta.glob<{ default: Fachada }>('../privado/*.ts', { eager: true })).map((m) => m.default),
  farmacia,
  coviran,
  ...FACHADAS,
];
/** ¿Delante de una fachada local? Ahí no se ponen farolas ni coches, para que se vea entera. */
export const delante = (e: number, n: number, r = 8) =>
  enAmargura(e, n) || LOCALES.some((f) => Math.hypot(f.at[0] - e, f.at[1] - n) < r);
