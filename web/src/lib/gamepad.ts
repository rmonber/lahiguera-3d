/** Mando de PlayStation, Xbox o compatible (Gamepad API del navegador). Se consulta en cada fotograma.
 *  A pie y al volante mueve al paseante; con un panel abierto recorre sus botones, y en el mapa mueve la mira. */
import type { Walker } from './controls';
import { prefs } from './prefs';

const $ = (id: string) => document.getElementById(id)!;
/** Botones de la disposición estándar: PlayStation / Xbox. */
const B = { ok: 0, back: 1, ride: 2, view: 3, aerial: 4, run: 5, brake: 6, gas: 7, map: 8, menu: 9, stick: 10, up: 12, down: 13, left: 14, right: 15 };
const DEAD = 0.16; // holgura de las palancas gastadas
const LOOK = 2.7; // rad/s con la palanca a fondo

type Tools = {
  notify: (text: string) => void;
  sound: () => void;
  map: { move: (dx: number, dy: number) => void; zoom: (factor: number) => void; go: () => void };
  near: () => boolean;
};

/** Palanca sin holgura en el centro y hasta 1 en el borde. */
function stick(x = 0, y = 0): [number, number] {
  const l = Math.hypot(x, y);
  if (l < DEAD) return [0, 0];
  const k = Math.min(1, (l - DEAD) / (0.95 - DEAD)) / l;
  return [x * k, y * k];
}

export function setupGamepad(walker: Walker, { notify, sound, map, near }: Tools) {
  let before: boolean[] = [], running = false, held = '', again = 0, current = -1;
  const name = (id: string) => /054c|playstation|dualshock|dualsense|wireless controller/i.test(id) ? 'ps' : 'xbox';
  const help = $('help'), usual = help.textContent;

  addEventListener('gamepadconnected', (ev) => {
    const ps = name(ev.gamepad.id) === 'ps';
    help.textContent = ps
      ? 'Mando: L andar, R mirar, R2 correr, ✕ saltar, □ vehículo, △ 3ª persona, L1 aérea, Options menú.'
      : 'Mando: izquierda andar, derecha mirar, RT correr, A saltar, X vehículo, Y 3ª persona, LB aérea, Menú ajustes.';
    notify(ev.gamepad.mapping === 'standard' ? 'Mando conectado' : 'Mando conectado, pero el navegador no reconoce el modelo: algún botón puede estar cambiado');
  });
  addEventListener('gamepaddisconnected', () => {
    if (find()) return;
    walker.pad = null;
    help.textContent = usual;
    document.body.classList.remove('mando');
    notify('Mando desconectado');
  });
  // El resalte de los paneles es solo para quien va con el mando.
  addEventListener('pointerdown', () => document.body.classList.remove('mando'), { capture: true });

  /** El último mando usado; si no, el primero con palancas y botones de verdad. */
  function find() {
    const all = [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g?.connected && g.axes.length >= 2 && g.buttons.length >= 10);
    const used = all.find((g) => g.buttons.some((b) => b.pressed));
    if (used && used.index !== current) { current = used.index; before = used.buttons.map(() => true); } // lo ya pulsado no cuenta
    const g = all.find((x) => x.index === current) ?? all.find((x) => x.mapping === 'standard') ?? all[0];
    current = g?.index ?? -1;
    return g;
  }

  /** Lo que se puede elegir en un panel. Los cuadros de texto no: haría falta teclado. */
  function choices(dlg: HTMLElement) {
    const list = dlg.querySelector<HTMLElement>('.options:not([hidden])');
    return [...(list ?? dlg).querySelectorAll<HTMLElement>('button, input:not([type="text"]), summary, a[href]')]
      .filter((el) => el.checkVisibility() && !(el as HTMLButtonElement).disabled);
  }
  function step(dlg: HTMLElement, d: number, row: boolean) {
    const all = choices(dlg), here = document.activeElement as HTMLElement;
    if (!all.length) return;
    let i = all.indexOf(here);
    if (i < 0) return all[d > 0 ? 0 : all.length - 1].focus();
    const group = row && here.closest('.swatches'); // arriba y abajo saltan la fila de colores entera
    do i = (i + d + all.length) % all.length; while (group && group.contains(all[i]) && all[i] !== here);
    all[i].focus();
    all[i].scrollIntoView({ block: 'nearest' });
  }
  function slide(el: HTMLInputElement, d: number) {
    if (d > 0) el.stepUp(); else el.stepDown();
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function panel(dlg: HTMLDialogElement, hit: (b: number) => boolean, x: number, y: number, now: number) {
    if (hit(B.back) || hit(B.menu)) {
      const list = dlg.querySelector<HTMLElement>('.options:not([hidden])');
      if (list) (list.previousElementSibling as HTMLElement).click(); // cierra solo el desplegable
      else dlg.close();
      return;
    }
    if (hit(B.ok)) {
      const el = document.activeElement as HTMLElement;
      if (choices(dlg).includes(el)) el.click(); else step(dlg, 1, true);
      return;
    }
    const way = Math.abs(y) > 0.5 && Math.abs(y) >= Math.abs(x) ? (y > 0 ? 'down' : 'up') : Math.abs(x) > 0.5 ? (x > 0 ? 'right' : 'left') : '';
    if (!way) { held = ''; return; }
    if (way === held && now < again) return;
    again = now + (way === held ? 110 : 380); // al mantener, se repite
    held = way;
    const d = way === 'down' || way === 'right' ? 1 : -1, el = document.activeElement;
    if ((way === 'left' || way === 'right') && el instanceof HTMLInputElement && el.type === 'range') slide(el, d);
    else step(dlg, d, way === 'up' || way === 'down');
  }

  /** Antes de mover al paseante. `now` en ms, `dt` en s. */
  return (dt: number, now: number) => {
    const g = find();
    if (!g) return;
    const down = g.buttons.map((b) => b.pressed), was = before;
    before = down;
    const hit = (b: number) => !!down[b] && !was[b];
    const value = (b: number) => g.buttons[b]?.value ?? 0;
    const [lx, ly] = stick(g.axes[0], g.axes[1]), [rx, ry] = stick(g.axes[2], g.axes[3]);
    if (down.some((d, i) => d && !was[i])) { document.body.classList.add('mando'); sound(); }

    const dlg = document.querySelector<HTMLDialogElement>('dialog[open]');
    if (dlg) {
      walker.pad = null;
      const x = lx + +!!down[B.right] - +!!down[B.left], y = ly + +!!down[B.down] - +!!down[B.up];
      if (dlg.id !== 'mapdlg') return panel(dlg, hit, x, y, now);
      if (hit(B.back) || hit(B.map) || hit(B.menu)) dlg.close();
      else if (hit(B.ok)) map.go();
      else {
        if (x || y) map.move(x * dt, y * dt);
        const z = value(B.gas) - value(B.brake) - ry;
        if (Math.abs(z) > 0.1) map.zoom(Math.exp(-z * dt * 1.8));
      }
      return;
    }
    held = '';

    if (hit(B.stick)) running = !running;
    if (!lx && !ly) running = false;
    const run = running || !!down[B.run];
    walker.pad = walker.ride
      ? { x: lx, y: value(B.gas) - value(B.brake) || -ly, run }
      : { x: lx, y: -ly, run: run || value(B.gas) > 0.3 };
    // Curva suave: poco recorrido, giro fino.
    const turn = (v: number, l: number) => v * l * LOOK * dt * prefs.sens;
    if (rx || ry) { const l = Math.hypot(rx, ry); walker.turn(turn(rx, l), turn(ry, l) * 0.7); }

    if (document.body.classList.contains('photo')) {
      if (hit(B.ok) || hit(B.gas)) $('shoot').click();
      else if (hit(B.back) || hit(B.up) || hit(B.menu)) $('photoexit').click();
      return;
    }
    if (hit(B.ok)) walker.jump();
    if (hit(B.back)) { if (walker.aerial) walker.aerial = false; else if (near()) return; }
    for (const [b, id] of [[B.ride, 'ridebtn'], [B.view, 'view3'], [B.aerial, 'aerial'], [B.map, 'mapbtn'], [B.menu, 'menubtn'],
      [B.up, 'photobtn'], [B.left, 'streets'], [B.right, 'time'], [B.down, 'mutebtn']] as const)
      if (hit(b)) { $(id).click(); return; }
  };
}
