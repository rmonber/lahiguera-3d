/** Posición solar aproximada (error < 1°) en Lahiguera. Radianes; acimut desde el norte. */
const LAT = (37.97 * Math.PI) / 180, LON = -3.99;

export function sun(date: Date) {
  const rad = Math.PI / 180;
  const d = date.getTime() / 86_400_000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const ob = 23.439 * rad;
  const ra = Math.atan2(Math.cos(ob) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(ob) * Math.sin(L));
  const ha = ((18.697374558 + 24.06570982441908 * d) * 15 + LON) * rad - ra;
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(LAT) - Math.sin(LAT) * Math.cos(ha));
  return { alt, az };
}
