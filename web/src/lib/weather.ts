/** Tiempo actual de Lahiguera (Open-Meteo, CC BY 4.0) o el elegido a mano en el menú. */
import { prefs } from './prefs';

export type Weather = {
  cloud: number; rain: number; snow: number; fog: number; storm: boolean;
  wind: [number, number]; // hacia dónde empuja, en x y z de la escena (m/s)
  label: string;
};

const URL_NOW = 'https://api.open-meteo.com/v1/forecast?latitude=37.975&longitude=-3.99' +
  '&current=temperature_2m,weather_code,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,wind_direction_10m,visibility';

const calm: Weather = { cloud: 0, rain: 0, snow: 0, fog: 0, storm: false, wind: [0.6, 0.3], label: '' };
const PRESETS: Record<string, Partial<Weather>> = {
  despejado: {},
  nubes: { cloud: 0.55, wind: [3, 1] },
  lluvia: { cloud: 0.95, rain: 0.6, wind: [2, 1] },
  tormenta: { cloud: 1, rain: 1, storm: true, wind: [6, 2] },
  nieve: { cloud: 0.9, snow: 0.8 },
  niebla: { cloud: 0.7, fog: 0.9 },
};

/** Códigos WMO que devuelve Open-Meteo. */
function read(c: { temperature_2m: number; weather_code: number; cloud_cover_low: number; cloud_cover_mid: number; cloud_cover_high: number; wind_speed_10m: number; wind_direction_10m: number; visibility: number }): Weather {
  const code = c.weather_code;
  const strength = [51, 61, 71, 80, 85].includes(code) ? 0.35 : [53, 63, 73, 81, 56, 66].includes(code) ? 0.65 : 1;
  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const storm = code >= 95;
  const rain = !snow && code >= 51;
  const from = (c.wind_direction_10m * Math.PI) / 180, speed = c.wind_speed_10m / 3.6;
  const sky = storm ? 'Tormenta' : snow ? 'Nieve' : rain ? (code < 60 ? 'Llovizna' : 'Lluvia')
    : code === 45 || code === 48 ? 'Niebla' : ['Despejado', 'Casi despejado', 'Algunas nubes', 'Cubierto'][code] ?? 'Despejado';
  return {
    // Las nubes altas son un velo fino que deja ver el Sol y la Luna: pesan mucho menos que las bajas.
    cloud: 1 - (1 - c.cloud_cover_low / 100) * (1 - 0.8 * c.cloud_cover_mid / 100) * (1 - 0.35 * c.cloud_cover_high / 100),
    rain: rain ? strength : 0,
    snow: snow ? strength : 0,
    fog: code === 45 || code === 48 ? 0.85 : c.visibility < 4000 ? 1 - c.visibility / 4000 : 0,
    storm,
    wind: [-Math.sin(from) * speed, Math.cos(from) * speed],
    label: `${Math.round(c.temperature_2m)} °C · ${sky} en Lahiguera ahora`,
  };
}

export function setupWeather(changed: () => void) {
  let live: Weather = calm, asked = 0;
  async function refresh() {
    // El dato cambia cada 15 minutos: no se pide antes, ni con la pestaña oculta.
    if (prefs.weather !== 'real' || document.hidden || Date.now() - asked < 15 * 60_000) return;
    asked = Date.now();
    try {
      const res = await fetch(URL_NOW);
      if (!res.ok) throw new Error(String(res.status));
      live = read((await res.json()).current);
      changed();
    } catch {
      live = calm; // sin conexión: cielo despejado y sin rótulo
    }
  }
  setInterval(refresh, 60_000);
  document.addEventListener('visibilitychange', refresh);
  void refresh();
  return {
    refresh,
    get now(): Weather {
      return prefs.weather === 'real' ? live : { ...calm, ...PRESETS[prefs.weather] };
    },
  };
}
