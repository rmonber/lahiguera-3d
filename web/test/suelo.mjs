// Qué suelo dice Town.surface() en puntos conocidos del town.bin real.
// Uso: node --experimental-strip-types test/suelo.mjs
import { readFileSync } from 'node:fs';
import { isDirt, Town } from '../src/lib/town.ts';

const file = readFileSync(new URL('../public/data/town.bin', import.meta.url));
const town = new Town(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
/** Punto en el centro del primer tramo de una vía, apartado `off` metros. */
const beside = (r, off) => {
  const [ax, ay, bx, by] = r.pts, l = Math.hypot(bx - ax, by - ay);
  return [(ax + bx) / 2 - ((by - ay) / l) * off, (ay + by) / 2 + ((bx - ax) / l) * off];
};
let bad = 0;
const check = (what, ok) => { console.log(ok ? 'ok ' : 'MAL', what); if (!ok) bad++; };
const share = (roads, off, want) =>
  roads.filter((r) => town.surface(...beside(r, off(r))) === want).length / roads.length;

const streets = town.roads.filter((r) => !isDirt(r) && r.name);
const tracks = town.roads.filter(isDirt);
console.log(`${town.roads.length} vías, ${tracks.length} de tierra (${tracks.filter((r) => r.name).length} con nombre)`);
check('el centro de una calle es asfalto', share(streets, () => 0, 'asfalto') === 1);
const side = share(streets, (r) => r.width / 2 + 0.5, 'acera');
check(`junto a la calle hay acera (${Math.round(side * 100)} %; el resto es un cruce)`, side > 0.8);
const dirt = share(tracks, () => 0, 'tierra');
check(`los caminos son de tierra (${Math.round(dirt * 100)} %; el resto cruza asfalto)`, dirt >= 0.8);
check('lejos del pueblo, tierra', town.surface(town.half - 30, town.half - 30) === 'tierra');
process.exit(bad ? 1 : 0);
