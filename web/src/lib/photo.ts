/** Modo foto: se ocultan los botones y la imagen se guarda (o se comparte) con la atribución de los datos. */
import type * as THREE from 'three';
import type { Walker } from './controls';
import type { Town } from './town';

const $ = (id: string) => document.getElementById(id)!;
const CREDITS = '© D. G. del Catastro · MDT05, PNOA-LiDAR y ortofoto PNOA CC BY 4.0 scne.es · © colaboradores de OpenStreetMap (ODbL) · Open-Meteo.com';

type Ctx = { town: Town; walker: Walker; renderer: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.Camera; touch: boolean };

export function setupPhoto({ town, walker, renderer, scene, cam, touch }: Ctx) {
  const on = () => document.body.classList.contains('photo');
  function set(active: boolean) {
    document.body.classList.toggle('photo', active);
    $('photobar').hidden = !active;
    (document.activeElement as HTMLElement | null)?.blur();
  }

  function take() {
    renderer.render(scene, cam); // hay que copiarlo en la misma tarea que el dibujo
    const src = renderer.domElement;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const c = out.getContext('2d')!;
    c.drawImage(src, 0, 0);
    const pad = Math.round(out.width * 0.015);
    const fit = (text: string, size: number) => {
      do c.font = `${size}px system-ui, sans-serif`;
      while (c.measureText(text).width > out.width - 2 * pad && --size > 8);
      return size;
    };
    const small = fit(CREDITS, Math.max(12, Math.round(out.width / 100)));
    c.fillStyle = '#0008';
    c.fillRect(0, out.height - small * 3.6 - pad, out.width, small * 3.6 + pad);
    c.fillStyle = '#fff';
    c.fillText(CREDITS, pad, out.height - pad);
    const title = `Lahiguera en 3D · ${town.street(walker.e, walker.n)}`;
    fit(title, Math.round(small * 1.5));
    c.fillText(title, pad, out.height - pad - small * 1.6);

    out.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], 'lahiguera-3d.jpg', { type: 'image/jpeg' });
      if (touch && navigator.canShare?.({ files: [file] })) {
        navigator.share({ files: [file] }).catch((err) => { if (err.name !== 'AbortError') save(file); });
      } else save(file);
    }, 'image/jpeg', 0.92);
    $('flash').animate([{ opacity: 0.8 }, { opacity: 0 }], 350);
  }

  function save(file: File) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }

  $('photobtn').onclick = () => {
    ($('menu') as HTMLDialogElement).close();
    set(true);
  };
  $('shoot').onclick = take;
  $('photoexit').onclick = () => set(false);
  addEventListener('keydown', (ev) => {
    if (ev.repeat || document.querySelector('dialog[open]')) return;
    if (ev.code === 'KeyP') set(!on());
    else if (on() && ev.code === 'Escape') set(false);
    else if (on() && ev.code === 'Enter') { ev.preventDefault(); take(); }
  });
}
