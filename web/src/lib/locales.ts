/** Fachadas modeladas a mano (src/privado, fuera de git). Si la carpeta está, se incluyen en la web. */
import type * as THREE from 'three';
import { enAmargura, FACHADAS } from './amargura';
import { CAJA_RURAL } from './caja-rural';
import { CARAPAPA } from './carapapa';
import { coviran } from './coviran';
import { CUEVA } from './cueva';
import { ESTANCO } from './estanco';
import { farmacia } from './farmacia';
import { OLIVO } from './olivo';
import { PANADERIA } from './panaderia';
import { TALLER } from './taller';
import { LIJARCIO } from './lijarcio';
import type { Town } from './town';
import { UNICAJA } from './unicaja';
import { VECINAS } from './vecinas';

export interface Fachada {
  at: [e: number, n: number]; // punto medio de la pared que sustituye
  top?(height: Town['height']): number; // cota del alero, si no vale la del LiDAR
  build(w: { a: [number, number]; c: [number, number]; bot: number; top: number; height: Town['height'] }): THREE.Object3D;
  pisos?: number; // solo en el volumen de esas plantas, si hay dos pegados con la misma pared
  radio?: number; // cuánto puede distar `at` del centro de la pared (1 m)
  hastial?: true; // la cumbrera va hacia dentro: esta pared acaba en pico
  paso?: number[][]; // anillos que frenan al andar en vez de la planta entera: la casa tiene un túnel
  terraza?: true; // sin tejado: el suelo de la terraza lo pone la fachada
  tono?: string; // color de las demás paredes de esa casa
  obstaculo?: number[]; // anillo e, n, e, n… de lo que sale de la pared y no se puede atravesar
  obstaculos?: number[][]; // lo mismo, si son varios
  despejado?: number; // sin árboles a menos de esos metros de `at`: en las fotos no hay
  libre?: number; // metros alrededor de `at` sin farolas ni coches, si hacen falta más de los normales
  farolas?: [e: number, n: number, x: number, y: number][]; // las que se ven en las fotos, y hacia dónde alumbran
  bombillas?: [e: number, n: number][]; // farolas que dibuja la propia fachada: solo su luz
  arboles?: number[]; // e, n de los que se ven en las fotos y faltan en los datos
  night?(k: number): void; // sus luces, de 0 (día) a 1
}
// Las de src/privado, hechas con fotos del mantenedor, van primero: mandan sobre las demás.
export const LOCALES: Fachada[] = [
  ...Object.values(import.meta.glob<{ default: Fachada }>('../privado/*.ts', { eager: true })).map((m) => m.default),
  farmacia,
  coviran,
  ...VECINAS,
  ...UNICAJA,
  ...PANADERIA,
  ...LIJARCIO,
  ...CUEVA,
  ...OLIVO,
  ...ESTANCO,
  ...CAJA_RURAL,
  ...TALLER,
  ...CARAPAPA,
  ...FACHADAS,
];
/** Antes de levantar el pueblo: sus obstáculos y los árboles que ya no están. */
export function prepararLocales(t: Town) {
  for (const f of LOCALES) for (const o of [...(f.obstaculo ? [f.obstaculo] : []), ...(f.obstaculos ?? [])]) t.addSolid(new Float32Array(o));
  for (const f of LOCALES) {
    if (!f.paso) continue;
    const casa = t.buildings.find(({ rings: [r] }) => r.some((_, i) => i % 2 === 0 && Math.hypot((r[i] + r[(i + 2) % r.length]) / 2 - f.at[0], (r[i + 1] + r[(i + 3) % r.length]) / 2 - f.at[1]) < 0.3));
    if (casa) casa.solid = f.paso.map((o) => new Float32Array(o));
  }
  const lejos = (i: number) => !LOCALES.some((f) => f.despejado && Math.hypot(f.at[0] - t.trees[i], f.at[1] - t.trees[i + 1]) < f.despejado);
  t.trees = new Float32Array([...t.trees.filter((_, k) => lejos(k - (k % 2))), ...LOCALES.flatMap((f) => f.arboles ?? [])]);
}
/** La fachada local que sustituye a la pared de centro (e, n) en una casa de `pisos` plantas. */
export const localEn = (e: number, n: number, pisos: number) =>
  LOCALES.find((f) => (!f.pisos || f.pisos === pisos) && Math.hypot(f.at[0] - e, f.at[1] - n) < (f.radio ?? 1));
/** ¿Delante de una fachada local? Ahí no se ponen farolas ni coches, para que se vea entera. */
export const delante = (e: number, n: number, r = 8) =>
  enAmargura(e, n) || LOCALES.some((f) => Math.hypot(f.at[0] - e, f.at[1] - n) < Math.max(r, f.libre ?? 0));
