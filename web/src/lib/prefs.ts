/** Ajustes del visitante; se recuerdan en su navegador. */
export const prefs = {
  third: false,
  cross: true,
  bob: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  fps: false,
  fx: true, // efectos de realismo.ts
  shadows: !matchMedia('(pointer: coarse)').matches,
  sens: 1,
  fov: 70,
  quality: 'media' as 'baja' | 'media' | 'alta',
  sound: true,
  volume: 0.7,
  weather: 'real',
  season: 'real',
  hour: 0, // botón de hora: real, mediodía, atardecer o noche
  name: '',
  welcomed: false, // ya ha pasado por la bienvenida
  style: 'corto',
  skin: '#c99476',
  hair: '#3b2a1e',
  shirt: '#3f6f8f',
  pants: '#2f3d57',
  shoes: '#2b2320',
};

const KEY = 'lahiguera-ajustes';
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
  for (const [k, v] of Object.entries(saved))
    if (k in prefs && typeof v === typeof prefs[k as keyof typeof prefs]) Object.assign(prefs, { [k]: v });
} catch { /* sin almacenamiento o dato roto: valen los de partida */ }

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* navegación privada */ }
}
