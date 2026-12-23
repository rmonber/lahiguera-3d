/** Minimapa, buscador de calles y enlace para compartir el sitio donde estás. */
import type { Walker } from './controls';
import type { Town } from './town';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const MAP = 2048, NEAR = 240; // px del plano base y metros que abarca el minimapa

/** Plano de todo el terreno, dibujado una sola vez. */
function drawMap(t: Town) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = MAP;
  const c = cv.getContext('2d')!, s = MAP / (2 * t.half);
  const path = (p: Float32Array) => {
    for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo']((p[i] + t.half) * s, (t.half - p[i + 1]) * s);
  };
  c.fillStyle = '#cbbd92';
  c.fillRect(0, 0, MAP, MAP);
  c.fillStyle = '#7b885c';
  for (let i = 0; i < t.oliveH.length; i++)
    c.fillRect((t.olives[i * 2] + t.half) * s - 1.5, (t.half - t.olives[i * 2 + 1]) * s - 1.5, 3, 3);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = '#fff';
  for (const r of t.roads) {
    c.lineWidth = Math.max(r.width, 4) * s;
    c.beginPath(); path(r.pts); c.stroke();
  }
  c.fillStyle = '#9a6a52';
  c.beginPath();
  for (const b of t.buildings) for (const r of b.rings) { path(r); c.closePath(); }
  c.fill('evenodd');
  return cv;
}

export function setupUI(town: Town, walker: Walker, touch: boolean) {
  const base = drawMap(town), scale = MAP / (2 * town.half);
  const mini = $<HTMLCanvasElement>('minimap'), big = $<HTMLCanvasElement>('bigmap');
  const mapDlg = $<HTMLDialogElement>('mapdlg'), streetDlg = $<HTMLDialogElement>('streetdlg');

  /** Dibuja en `cv` el cuadrado de `side` metros centrado en (e, n), con la flecha del paseante. */
  function view(cv: HTMLCanvasElement, e: number, n: number, side: number) {
    const size = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2));
    if (!size) return;
    if (cv.width !== size) cv.width = cv.height = size;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#cbbd92';
    c.fillRect(0, 0, size, size);
    const k = size / (side * scale);
    c.setTransform(k, 0, 0, k, size / 2, size / 2);
    c.drawImage(base, -(e + town.half) * scale, -(town.half - n) * scale);
    c.setTransform(1, 0, 0, 1, size / 2 + ((walker.e - e) / side) * size, size / 2 - ((walker.n - n) / side) * size);
    c.rotate(-walker.yaw);
    const a = Math.min(16, Math.max(7, size * 0.035));
    c.beginPath();
    c.moveTo(0, -a * 1.4); c.lineTo(a, a); c.lineTo(0, a * 0.45); c.lineTo(-a, a);
    c.closePath();
    c.fillStyle = '#d7263d'; c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.fill(); c.stroke();
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  // El plano grande se centra en los edificios.
  let w = Infinity, e = -Infinity, s = Infinity, n = -Infinity;
  for (const b of town.buildings)
    for (let i = 0; i < b.rings[0].length; i += 2) {
      w = Math.min(w, b.rings[0][i]); e = Math.max(e, b.rings[0][i]);
      s = Math.min(s, b.rings[0][i + 1]); n = Math.max(n, b.rings[0][i + 1]);
    }
  const all = { e: (w + e) / 2, n: (s + n) / 2, side: Math.max(e - w, n - s) + 80 };

  function open(dlg: HTMLDialogElement) {
    walker.release();
    document.exitPointerLock?.();
    dlg.showModal();
  }
  const openMap = () => { open(mapDlg); view(big, all.e, all.n, all.side); };
  big.onclick = (ev) => {
    const r = big.getBoundingClientRect();
    walker.goTo(all.e + ((ev.clientX - r.left) / r.width - 0.5) * all.side,
      all.n - ((ev.clientY - r.top) / r.height - 0.5) * all.side);
    mapDlg.close();
  };

  const names = [...new Set(town.roads.map((r) => r.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const q = $<HTMLInputElement>('q'), list = $('list');
  function goStreet(name: string) {
    const length = (p: Float32Array) => {
      let l = 0;
      for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      return l;
    };
    const road = town.roads.filter((r) => r.name === name).sort((a, b) => length(b.pts) - length(a.pts))[0];
    const p = road.pts, spots: { e: number; n: number; yaw: number; d: number }[] = [];
    const half = length(p) / 2;
    for (let i = 2, done = 0; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], len = Math.hypot(dx, dy);
      for (let t = 0; t <= len; t += 2)
        spots.push({ e: p[i - 2] + (dx * t) / (len || 1), n: p[i - 1] + (dy * t) / (len || 1), yaw: Math.atan2(-dx, dy), d: Math.abs(done + t - half) });
      done += len;
    }
    spots.sort((a, b) => a.d - b.d);
    const at = spots.find((x) => !town.blocked(x.e, x.n, 0.5)) ?? spots[0];
    walker.goTo(at.e, at.n, at.yaw);
    streetDlg.close();
  }
  function filter() {
    const found = names.filter((x) => plain(x).includes(plain(q.value.trim())));
    list.replaceChildren(...found.map((name) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.onclick = () => goStreet(name);
      li.append(b);
      return li;
    }));
    if (!found.length) list.textContent = 'No hay ninguna calle con ese nombre.';
  }
  q.oninput = filter;
  q.onkeydown = (ev) => {
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    list.querySelector('button')?.click();
  };
  const openStreets = () => { q.value = ''; filter(); open(streetDlg); };

  let timer = 0;
  function toast(text: string) {
    const el = $('toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(timer);
    timer = window.setTimeout(() => (el.hidden = true), 3500);
  }
  async function share() {
    const p = [walker.e.toFixed(1), walker.n.toFixed(1), walker.yaw.toFixed(2), walker.pitch.toFixed(2), +walker.aerial];
    const url = `${location.origin}${location.pathname}?p=${p.join(',')}`;
    try {
      if (touch && navigator.share) await navigator.share({ title: 'Lahiguera en 3D', url });
      else { await navigator.clipboard.writeText(url); toast('Enlace copiado: pégalo donde quieras'); }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') prompt('Copia este enlace:', url);
    }
  }

  // Quien abre un enlace compartido aparece en ese sitio.
  const shared = new URLSearchParams(location.search).get('p')?.split(',').map(Number);
  if (shared && shared.length >= 4 && shared.every(Number.isFinite)) {
    const [se, sn, yaw, pitch, aerial] = shared;
    walker.goTo(se, sn, yaw, Math.max(-1.45, Math.min(1.45, pitch)));
    walker.aerial = aerial === 1;
  }

  for (const [id, action] of [['mapbtn', openMap], ['streets', openStreets], ['share', share]] as const)
    $(id).onclick = (ev) => { (ev.currentTarget as HTMLElement).blur(); action(); };
  for (const dlg of [mapDlg, streetDlg]) dlg.addEventListener('keydown', (ev) => ev.stopPropagation());
  addEventListener('keydown', (ev) => {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || document.querySelector('dialog[open]')) return;
    if (ev.code === 'KeyM') { ev.preventDefault(); openMap(); }
    if (ev.code === 'KeyB') { ev.preventDefault(); openStreets(); }
  });

  return { update: () => view(mini, walker.e, walker.n, walker.aerial ? NEAR * 2 : NEAR) };
}
