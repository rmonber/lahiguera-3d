/** Sol, Luna y cielo vistos desde Lahiguera (error < 1°). Radianes; acimut desde el norte. */
const RAD = Math.PI / 180;
const LAT = 37.97 * RAD, LON = -3.99;
/** Días desde el mediodía del 1-1-2000 (UTC). */
const days = (date: Date) => date.getTime() / 86_400_000 + 2440587.5 - 2451545;
/** Tiempo sidéreo local: qué parte del cielo está ahora en el meridiano. */
export const sidereal = (date: Date) => ((18.697374558 + 24.06570982441908 * days(date)) * 15 + LON) * RAD;

function horizontal(ra: number, dec: number, date: Date) {
  const ha = sidereal(date) - ra;
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(LAT) - Math.sin(LAT) * Math.cos(ha));
  return { alt, az };
}

/** Altura a la que se ve un astro: el aire lo levanta, más de medio grado en el horizonte (fórmula de Sæmundsson). */
export const apparent = (alt: number) =>
  alt < -2 * RAD ? alt : alt + (1.02 / 60) * RAD / Math.tan(alt + (10.3 / (alt / RAD + 5.11)) * RAD);

/** Matriz (por filas) que pasa de coordenadas ecuatoriales a las de la escena: x este, y arriba, z sur. */
export function starMatrix(date: Date): number[] {
  const t = sidereal(date), c = Math.cos(t), s = Math.sin(t), cl = Math.cos(LAT), sl = Math.sin(LAT);
  return [-s, c, 0, cl * c, cl * s, sl, sl * c, sl * s, -cl];
}

/** Luna (fórmulas de baja precisión del Astronomical Almanac, con paralaje) y fracción iluminada. */
export function moon(date: Date) {
  const d = days(date), T = d / 36525;
  const at = (base: number, rate: number) => (base + rate * T) * RAD;
  const M = at(135.0, 477198.87), E = at(259.3, -413335.36), V = at(235.7, 890534.22), A = at(269.9, 954397.74);
  const lon = (218.32 + 481267.881 * T + 6.29 * Math.sin(M) - 1.27 * Math.sin(E) + 0.66 * Math.sin(V) + 0.21 * Math.sin(A)
    - 0.19 * Math.sin(at(357.5, 35999.05)) - 0.11 * Math.sin(at(186.5, 966404.03))) * RAD;
  const lat = (5.13 * Math.sin(at(93.3, 483202.02)) + 0.28 * Math.sin(at(228.2, 960400.89))
    - 0.28 * Math.sin(at(318.3, 6003.15)) - 0.17 * Math.sin(at(217.6, -407332.21))) * RAD;
  const parallax = (0.9508 + 0.0518 * Math.cos(M) + 0.0095 * Math.cos(E) + 0.0078 * Math.cos(V) + 0.0028 * Math.cos(A)) * RAD;
  const ob = 23.439 * RAD;
  const x = Math.cos(lat) * Math.cos(lon);
  const y = Math.cos(ob) * Math.cos(lat) * Math.sin(lon) - Math.sin(ob) * Math.sin(lat);
  const z = Math.sin(ob) * Math.cos(lat) * Math.sin(lon) + Math.cos(ob) * Math.sin(lat);
  const pos = horizontal(Math.atan2(y, x), Math.asin(z), date);
  pos.alt -= parallax * Math.cos(pos.alt); // desde la superficie se ve algo más baja que desde el centro
  const g = (357.529 + 0.98560028 * d) * RAD;
  const sunLon = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  return { ...pos, lit: (1 - Math.cos(lat) * Math.cos(lon - sunLon)) / 2 };
}

export function sun(date: Date) {
  const d = days(date);
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const ob = 23.439 * RAD;
  return horizontal(Math.atan2(Math.cos(ob) * Math.sin(L), Math.cos(L)), Math.asin(Math.sin(ob) * Math.sin(L)), date);
}
