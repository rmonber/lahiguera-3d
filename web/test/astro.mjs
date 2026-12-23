// Sol y Luna contra las efemérides de NASA JPL Horizons (lugar -3.99, 37.975).
// Uso: node --experimental-strip-types test/astro.mjs
import { moon, sun } from '../src/lib/sun.ts';

// fecha UTC, acimut y altura (grados); en la Luna además % iluminado.
const CASES = [
  ['2026-12-23T12:00Z', [176.08, 28.53], [5.07, -24.5, 99.4]],
  ['2026-12-23T20:00Z', [265.55, -33.69], [83.11, 38.4, 99.8]],
  ['2027-03-15T21:00Z', [294.7, -30.33], [262.42, 56.9, 51.9]],
  ['2027-06-21T05:00Z', [59.92, 0.69], [222.13, 15.33, 95.9]],
];
const deg = 180 / Math.PI;
const off = (p, [az, alt]) =>
  Math.hypot((((p.az * deg - az + 540) % 360) - 180) * Math.cos(p.alt), p.alt * deg - alt);
let bad = 0;
for (const [when, s, m] of CASES) {
  const date = new Date(when), mine = moon(date);
  const es = off(sun(date), s), em = off(mine, m), el = Math.abs(mine.lit * 100 - m[2]);
  const ok = es < 1 && em < 1 && el < 2;
  if (!ok) bad++;
  console.log(ok ? 'ok ' : 'MAL', when, `Sol ${es.toFixed(2)}°  Luna ${em.toFixed(2)}°  iluminada ${el.toFixed(1)} puntos`);
}
process.exit(bad ? 1 : 0);
