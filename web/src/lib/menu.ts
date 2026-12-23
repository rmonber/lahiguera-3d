/** Menú (Esc o botón): ajustes, controles e información. */
import type { Walker } from './controls';
import { prefs, save } from './prefs';
import { setupWidgets } from './widgets';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export function setupMenu(walker: Walker, canvas: HTMLElement, apply: () => void, wardrobe: () => void) {
  const dlg = $<HTMLDialogElement>('menu');
  const inputs = [...dlg.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-pref]')];
  const refresh = setupWidgets(dlg);

  function open() {
    if (document.querySelector('dialog[open]') || document.body.classList.contains('photo')) return;
    walker.release();
    for (const el of inputs) {
      const v = prefs[el.dataset.pref as keyof typeof prefs];
      if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = v as boolean;
      else el.value = String(v);
    }
    refresh();
    dlg.showModal();
    document.exitPointerLock?.();
  }
  for (const el of inputs)
    el.oninput = () => {
      const k = el.dataset.pref as keyof typeof prefs;
      const value = el instanceof HTMLInputElement && el.type === 'checkbox' ? el.checked
        : typeof prefs[k] === 'number' ? Number(el.value) : el.value;
      Object.assign(prefs, { [k]: value });
      save();
      apply();
    };

  $('dressbtn').onclick = () => { dlg.close(); wardrobe(); };
  $('menubtn').onclick = (ev) => { (ev.currentTarget as HTMLElement).blur(); open(); };
  dlg.addEventListener('keydown', (ev) => ev.stopPropagation());
  addEventListener('keydown', (ev) => {
    if (ev.code === 'Escape' && !document.querySelector('dialog[open]')) { ev.preventDefault(); open(); }
  });
  // Con el ratón capturado el navegador se queda el Esc: al soltarse el ratón se abre el menú.
  let locked = false;
  document.addEventListener('pointerlockchange', () => {
    const now = document.pointerLockElement === canvas;
    if (locked && !now) open();
    locked = now;
  });
}
