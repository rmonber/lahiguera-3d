/** Fachadas modeladas a mano (src/privado, fuera de git). Solo en desarrollo: nunca van en la versión publicada. */
import type * as THREE from 'three';
import type { Town } from './town';

export interface Fachada {
  at: [e: number, n: number]; // punto medio de la pared que sustituye
  build(w: { a: [number, number]; c: [number, number]; bot: number; top: number; height: Town['height'] }): THREE.Object3D;
}
export const LOCALES: Fachada[] = import.meta.env.DEV
  ? Object.values(import.meta.glob<{ default: Fachada }>('../privado/*.ts', { eager: true })).map((m) => m.default)
  : [];
/** ¿Delante de una fachada local? Ahí no se ponen farolas ni coches, para que se vea entera. */
export const delante = (e: number, n: number) => LOCALES.some((f) => Math.hypot(f.at[0] - e, f.at[1] - n) < 8);
