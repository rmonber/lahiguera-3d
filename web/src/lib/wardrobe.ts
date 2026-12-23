/** Vestuario: nombre y aspecto del personaje, viéndolo de frente mientras se cambia. */
import type { Walker } from './controls';
import { prefs, save } from './prefs';
import { setupWidgets } from './widgets';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const COLORS = {
  skin: ['#f1c7a5', '#dca983', '#c99476', '#a8734f', '#7a4f35', '#553523'],
  hair: ['#1d1714', '#3b2a1e', '#7a4a26', '#c99a4e', '#a5371f', '#c9c6c0'],
  shirt: ['#3f6f8f', '#b23a48', '#3f7d55', '#d99a2b', '#6b4e8f', '#e8e4da', '#2b2f36'],
  pants: ['#2f3d57', '#1f2228', '#6b5b45', '#8a8f96', '#4b5a3a', '#7a2f35'],
  shoes: ['#2b2320', '#f0ede6', '#7a3b2a', '#2f4f7f', '#b23a48'],
} as const;

export function setupWardrobe(walker: Walker, dress: () => void) {
  const dlg = $<HTMLDialogElement>('wardrobe');
  const name = $<HTMLInputElement>('pname'), style = $<HTMLSelectElement>('pstyle');
  const rows = [...dlg.querySelectorAll<HTMLElement>('[data-colors]')];
  const refresh = setupWidgets(dlg);

  const mark = () => {
    for (const row of rows)
      for (const b of row.querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b.value === prefs[row.dataset.colors as keyof typeof COLORS]));
  };
  const changed = () => { save(); dress(); mark(); };

  for (const row of rows) {
    const key = row.dataset.colors as keyof typeof COLORS;
    COLORS[key].forEach((color, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.value = color;
      b.setAttribute('aria-label', `${row.getAttribute('aria-label')} ${i + 1}`);
      b.style.background = color;
      b.onclick = () => { prefs[key] = color; changed(); };
      row.append(b);
    });
  }
  name.oninput = () => { prefs.name = name.value; changed(); };
  style.oninput = () => { prefs.style = style.value; changed(); };
  dlg.addEventListener('keydown', (ev) => ev.stopPropagation());
  dlg.addEventListener('close', () => (walker.editing = false));

  return function open(done = 'Listo') {
    $('wdone').textContent = done;
    walker.release();
    walker.editing = true;
    name.value = prefs.name;
    style.value = prefs.style;
    refresh();
    mark();
    dlg.showModal();
    document.exitPointerLock?.();
  };
}
