/** Ajustes del visitante; se recuerdan en su navegador. */
export const prefs = {
  third: false,
  cross: true,
  bob: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  fps: false,
  shadows: !matchMedia('(pointer: coarse)').matches,
  sens: 1,
  fov: 70,
  quality: 'media' as 'baja' | 'media' | 'alta',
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
