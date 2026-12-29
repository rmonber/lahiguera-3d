/** Fachadas modeladas a mano (src/privado, fuera de git). Si la carpeta está, se incluyen en la web. */
import type * as THREE from 'three';
import { enAmargura, FACHADAS } from './amargura';
import { coviran } from './coviran';
import { farmacia } from './farmacia';
import type { Town } from './town';
import { VECINAS } from './vecinas';

export interface Fachada {
  at: [e: number, n: number]; // punto medio de la pared que sustituye
  top?(height: Town['height']): number; // cota del alero, si no vale la del LiDAR
  build(w: { a: [number, number]; c: [number, number]; bot: number; top: number; height: Town['height'] }): THREE.Object3D;
  pisos?: number; // solo en el volumen de esas plantas, si hay dos pegados con la misma pared
  radio?: number; // cuánto puede distar `at` del centro de la pared (1 m)
  terraza?: true; // sin tejado: el suelo de la terraza lo pone la fachada
  tono?: string; // color de las demás paredes de esa casa
  night?(k: number): void; // sus luces, de 0 (día) a 1
}
// Las de src/privado, hechas con fotos del mantenedor, van primero: mandan sobre las demás.
export const LOCALES: Fachada[] = [
  ...Object.values(import.meta.glob<{ default: Fachada }>('../privado/*.ts', { eager: true })).map((m) => m.default),
  farmacia,
  coviran,
  ...VECINAS,
  ...FACHADAS,
];
/** La fachada local que sustituye a la pared de centro (e, n) en una casa de `pisos` plantas. */
export const localEn = (e: number, n: number, pisos: number) =>
  LOCALES.find((f) => (!f.pisos || f.pisos === pisos) && Math.hypot(f.at[0] - e, f.at[1] - n) < (f.radio ?? 1));
/** ¿Delante de una fachada local? Ahí no se ponen farolas ni coches, para que se vea entera. */
export const delante = (e: number, n: number, r = 8) =>
  enAmargura(e, n) || LOCALES.some((f) => Math.hypot(f.at[0] - e, f.at[1] - n) < r);
