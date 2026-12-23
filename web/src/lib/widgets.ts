/**
 * Controles propios en lugar de los del navegador. El <select> y el <input> siguen ahí (guardan el valor y
 * avisan con «input»); el desplegable se dibuja aparte y los interruptores y barras son solo CSS.
 */
export function setupWidgets(root: HTMLElement) {
  const refreshers: (() => void)[] = [];

  for (const select of root.querySelectorAll('select')) {
    const name = select.getAttribute('aria-label') ?? '';
    const button = document.createElement('button'), list = document.createElement('div');
    button.type = 'button';
    button.className = 'drop';
    button.setAttribute('aria-haspopup', 'listbox');
    list.className = 'options';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', name);
    const options = [...select.options].map((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.value = o.value;
      b.textContent = o.text;
      b.setAttribute('role', 'option');
      b.onclick = () => {
        select.value = o.value;
        select.dispatchEvent(new Event('input', { bubbles: true }));
        show(false);
        refresh();
        button.focus();
      };
      list.append(b);
      return b;
    });
    const show = (open: boolean) => {
      list.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    };
    const refresh = () => {
      const chosen = select.options[select.selectedIndex]?.text ?? '';
      button.textContent = chosen;
      button.setAttribute('aria-label', `${name}: ${chosen}`);
      for (const b of options) b.setAttribute('aria-selected', String(b.value === select.value));
    };
    button.onclick = () => {
      const open = !!list.hidden;
      show(open);
      if (!open) return;
      (options[select.selectedIndex] ?? options[0]).focus({ preventScroll: true });
      list.scrollIntoView({ block: 'nearest' });
    };
    const field = select.parentElement!;
    field.addEventListener('keydown', (ev) => {
      if (list.hidden) return;
      if (ev.key === 'Escape') { ev.preventDefault(); show(false); button.focus(); return; }
      const step = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
      if (!step) return;
      ev.preventDefault();
      const at = options.indexOf(document.activeElement as HTMLButtonElement);
      options[(at + step + options.length) % options.length].focus();
    });
    // Se cierra al tocar fuera o al irse el foco.
    field.addEventListener('focusout', (ev) => { if (ev.relatedTarget && !field.contains(ev.relatedTarget as Node)) show(false); });
    root.addEventListener('pointerdown', (ev) => { if (!field.contains(ev.target as Node)) show(false); });
    root.addEventListener('close', () => show(false));
    select.hidden = true;
    field.append(button, list);
    show(false);
    refreshers.push(refresh);
  }

  // Parte rellena de las barras deslizantes.
  for (const range of root.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
    const fill = () => {
      const min = Number(range.min), max = Number(range.max);
      range.style.setProperty('--p', `${((Number(range.value) - min) / (max - min)) * 100}%`);
    };
    range.addEventListener('input', fill);
    refreshers.push(fill);
  }

  /** Hay que llamarlo después de cambiar valores desde el código. */
  return () => refreshers.forEach((f) => f());
}
