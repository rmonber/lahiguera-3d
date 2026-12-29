/** Minimapa, buscador de calles y enlace para compartir el sitio donde estás. */
import type { Walker } from './controls';
import { NEGOCIOS, type Negocio } from './negocios';
import type { Spot } from './places';
import type { Portal, Town } from './town';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const MAP = 2048, NEAR = 240; // px del plano base y metros que abarca el minimapa

/** Dibuja el plano con `s` píxeles por metro; el punto (0, 0) del contexto es la esquina noroeste. */
function paint(c: CanvasRenderingContext2D, t: Town, s: number) {
  const path = (p: Float32Array) => {
    for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo']((p[i] + t.half) * s, (t.half - p[i + 1]) * s);
  };
  c.fillStyle = '#7b885c';
  const dot = Math.max(3, 3 * s);
  for (let i = 0; i < t.oliveH.length; i++)
    c.fillRect((t.olives[i * 2] + t.half) * s - dot / 2, (t.half - t.olives[i * 2 + 1]) * s - dot / 2, dot, dot);
  const green: Record<string, string> = { park: '#8fae5f', pitch: '#b5705a', swimming_pool: '#4aa8c4', playground: '#d3ac6c', square: '#fff' };
  for (const p of t.places) {
    if (!green[p.k] || p.xy.length < 6) continue;
    c.fillStyle = green[p.k];
    c.beginPath(); path(Float32Array.from(p.xy)); c.closePath(); c.fill();
  }
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = '#fff';
  for (const r of t.roads) {
    if (!r.width) continue;
    c.lineWidth = Math.max(r.width, 4) * s;
    c.beginPath(); path(r.pts); c.stroke();
  }
  c.fillStyle = '#9a6a52';
  c.beginPath();
  for (const b of t.buildings) for (const r of b.rings) { path(r); c.closePath(); }
  c.fill('evenodd');
}

/** Nombres de calle a lo largo de su tramo recto más largo, sin pisarse. */
function labels(c: CanvasRenderingContext2D, t: Town, s: number, px: number) {
  c.font = `600 ${px}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = px / 3;
  c.strokeStyle = '#fff';
  c.fillStyle = '#1f2933';
  const used: [number, number][] = [];
  for (const r of t.roads) {
    if (!r.name) continue;
    let best = 0, x = 0, y = 0, angle = 0;
    for (let i = 2; i < r.pts.length; i += 2) {
      const dx = r.pts[i] - r.pts[i - 2], dy = r.pts[i + 1] - r.pts[i - 1], len = Math.hypot(dx, dy);
      if (len <= best) continue;
      best = len;
      x = (r.pts[i] - dx / 2 + t.half) * s;
      y = (t.half - r.pts[i + 1] + dy / 2) * s;
      angle = Math.atan2(-dy, dx);
    }
    const width = c.measureText(r.name).width;
    if (best * s < width * 0.6 || used.some(([a, b]) => Math.hypot(a - x, b - y) < width * 0.7)) continue;
    used.push([x, y]);
    c.save();
    c.translate(x, y);
    c.rotate(angle > Math.PI / 2 ? angle - Math.PI : angle < -Math.PI / 2 ? angle + Math.PI : angle);
    c.strokeText(r.name, 0, 0);
    c.fillText(r.name, 0, 0);
    c.restore();
  }
}

/** Plano de todo el terreno para el minimapa, dibujado una sola vez. */
function drawMap(t: Town) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = MAP;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#cbbd92';
  c.fillRect(0, 0, MAP, MAP);
  paint(c, t, MAP / (2 * t.half));
  return cv;
}

export function setupUI(town: Town, walker: Walker, touch: boolean, places: Spot[], ver: (g: Negocio) => void) {
  const base = drawMap(town), scale = MAP / (2 * town.half);
  const mini = $<HTMLCanvasElement>('minimap'), big = $<HTMLCanvasElement>('bigmap');
  const mapDlg = $<HTMLDialogElement>('mapdlg'), streetDlg = $<HTMLDialogElement>('streetdlg');

  /** Ajusta el lienzo a su tamaño en pantalla y lo limpia. */
  function clear(cv: HTMLCanvasElement) {
    const size = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2));
    if (size && cv.width !== size) cv.width = cv.height = size;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#cbbd92';
    c.fillRect(0, 0, size, size);
    return [c, size] as const;
  }

  /** Flecha del paseante, dado el cuadrado de `side` metros centrado en (e, n) que se está viendo. */
  function arrow(c: CanvasRenderingContext2D, size: number, e: number, n: number, side: number) {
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

  /** Chincheta de cada negocio en el mapa grande y punto en el minimapa. `sitio` pasa de metros a píxeles. */
  function chinchetas(c: CanvasRenderingContext2D, r: number, sitio: (e: number, n: number) => [number, number]) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${r * 1.3}px system-ui, sans-serif`;
    for (const g of NEGOCIOS) {
      const [x, y] = sitio(...g.at);
      c.beginPath(); c.arc(x, y, r, 0, 7);
      c.fillStyle = g.color; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = r / 5; c.stroke();
      c.fillStyle = '#fff'; c.fillText(g.icono, x, y + r * 0.06);
    }
  }

  // El plano grande se centra en los edificios.
  let w = Infinity, e = -Infinity, s = Infinity, n = -Infinity;
  for (const b of town.buildings)
    for (let i = 0; i < b.rings[0].length; i += 2) {
      w = Math.min(w, b.rings[0][i]); e = Math.max(e, b.rings[0][i]);
      s = Math.min(s, b.rings[0][i + 1]); n = Math.max(n, b.rings[0][i + 1]);
    }
  const all = { e: (w + e) / 2, n: (s + n) / 2, side: Math.max(e - w, n - s) + 80 };

  /** Lo que enseña el mapa grande: centro y metros de lado. */
  const cam = { ...all };
  function drawBig() {
    const [c, size] = clear(big);
    if (!size) return;
    const k = size / cam.side; // píxeles por metro
    c.setTransform(1, 0, 0, 1, size / 2 - (cam.e + town.half) * k, size / 2 - (town.half - cam.n) * k);
    paint(c, town, k);
    const dpr = size / big.clientWidth;
    if (cam.side < 700) labels(c, town, k, 12 * dpr);
    arrow(c, size, cam.e, cam.n, cam.side);
    chinchetas(c, 12 * dpr, (e, n) => [size / 2 + (e - cam.e) * k, size / 2 - (n - cam.n) * k]);
  }
  let queued = false;
  function redraw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; drawBig(); });
  }
  /** Punto del pueblo bajo una posición de la pantalla. */
  function where(x: number, y: number) {
    const r = big.getBoundingClientRect();
    return {
      fx: (x - r.left) / r.width - 0.5, fy: (y - r.top) / r.height - 0.5,
      get e() { return cam.e + this.fx * cam.side; },
      get n() { return cam.n - this.fy * cam.side; },
    };
  }
  /** Acerca (factor < 1) o aleja manteniendo fijo lo que hay bajo (x, y). */
  function zoom(factor: number, x?: number, y?: number) {
    const r = big.getBoundingClientRect();
    const p = where(x ?? r.left + r.width / 2, y ?? r.top + r.height / 2);
    const e0 = p.e, n0 = p.n;
    cam.side = Math.max(90, Math.min(all.side, cam.side * factor));
    pan(e0 - p.fx * cam.side, n0 + p.fy * cam.side);
  }
  function pan(e: number, n: number) {
    const lim = town.half - cam.side / 2;
    const clamp = (v: number, mid: number) => (cam.side >= all.side ? mid : Math.max(-lim, Math.min(lim, v)));
    cam.e = clamp(e, all.e);
    cam.n = clamp(n, all.n);
    redraw();
  }

  // Un dedo o el ratón arrastran, dos dedos pellizcan, un toque sin mover salta allí.
  const fingers = new Map<number, { x: number; y: number }>();
  let travelled = 0;
  big.onpointerdown = (ev) => {
    big.setPointerCapture(ev.pointerId);
    if (!fingers.size) travelled = 0;
    fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  };
  big.onpointermove = (ev) => {
    const last = fingers.get(ev.pointerId);
    if (!last) return;
    const dx = ev.clientX - last.x, dy = ev.clientY - last.y;
    const other = [...fingers].find(([id]) => id !== ev.pointerId)?.[1];
    if (other) {
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(ev.clientX - other.x, ev.clientY - other.y);
      if (after > 0) zoom(before / after, (ev.clientX + other.x) / 2, (ev.clientY + other.y) / 2);
      travelled = Infinity; // un pellizco nunca es un toque
    } else {
      travelled += Math.hypot(dx, dy);
      const m = cam.side / big.clientWidth;
      pan(cam.e - dx * m, cam.n + dy * m);
    }
    fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  };
  big.onpointerup = (ev) => {
    if (!fingers.delete(ev.pointerId) || fingers.size || travelled > 8) return;
    const p = where(ev.clientX, ev.clientY);
    const cerca = negocio(p.e, p.n, 20);
    if (cerca) { mapDlg.close(); ver(cerca); return; }
    walker.goTo(p.e, p.n);
    mapDlg.close();
  };
  /** El negocio cuya chincheta está a menos de `px` píxeles de ese punto. */
  const negocio = (e: number, n: number, px: number) =>
    NEGOCIOS.find((g) => Math.hypot(g.at[0] - e, g.at[1] - n) < (px * cam.side) / big.clientWidth);
  big.onpointercancel = (ev) => fingers.delete(ev.pointerId);
  big.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    zoom(Math.exp(ev.deltaY * 0.0015), ev.clientX, ev.clientY);
  }, { passive: false });
  $('zoomin').onclick = () => zoom(0.6);
  $('zoomout').onclick = () => zoom(1 / 0.6);

  function open(dlg: HTMLDialogElement) {
    walker.release();
    document.exitPointerLock?.();
    dlg.showModal();
  }
  function openMap() {
    Object.assign(cam, all);
    fingers.clear();
    open(mapDlg);
    drawBig();
  }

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
  /** Delante del portal y mirándolo. */
  function goPortal(p: Portal) {
    const nx = p.nx ?? 0, ny = p.ny ?? -1;
    const d = [4, 3, 5, 2, 6, 1.2].find((d) => !town.blocked(p.e + nx * d, p.n + ny * d, 0.4)) ?? 0;
    walker.goTo(p.e + nx * d, p.n + ny * d, Math.atan2(nx, -ny), 0.05);
    streetDlg.close();
  }
  function filter() {
    const found = names.filter((x) => plain(x).includes(plain(q.value.trim())));
    const item = (text: string, go: () => void) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.onclick = go;
      li.append(b);
      return li;
    };
    const spots = places.filter((p) => plain(p.name).includes(plain(q.value.trim())));
    // «ancha 12»: el portal 12 de las calles que contengan «ancha».
    const asked = /^(.*?)[\s,]+(\d+\s?[a-z]?)$/.exec(plain(q.value.trim()));
    const doors = asked ? town.portals.filter((p) => plain(p.num) === asked[2].replace(/\s/, '') && plain(p.street).includes(asked[1]))
      .sort((a, b) => a.street.localeCompare(b.street, 'es')).slice(0, 12) : [];
    list.replaceChildren(
      ...doors.map((p) => item(`🚪 ${p.street}, ${p.num}`, () => goPortal(p))),
      ...spots.map((p) => item(`📍 ${p.name}`, () => { walker.goTo(p.e, p.n, p.yaw, 0.08); streetDlg.close(); })),
      ...found.map((name) => item(name, () => goStreet(name))),
    );
    if (!list.childElementCount) list.textContent = 'No hay ninguna calle, portal ni sitio con ese nombre.';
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
      if ((err as Error).name === 'AbortError') return;
      const link = $('link') as HTMLInputElement;
      link.value = url;
      walker.release();
      document.exitPointerLock?.();
      ($('linkdlg') as HTMLDialogElement).showModal();
      link.select();
    }
  }

  // El último sitio se guarda en este navegador para seguir desde allí la próxima vez.
  const PLACE = 'lahiguera-sitio';
  let kept = '';
  const keep = () => {
    const now = [walker.e.toFixed(1), walker.n.toFixed(1), walker.yaw.toFixed(2), walker.pitch.toFixed(2)].join();
    if (now === kept) return;
    kept = now;
    try { localStorage.setItem(PLACE, now); } catch { /* navegación privada */ }
  };
  try {
    const last = localStorage.getItem(PLACE)?.split(',').map(Number);
    if (last && last.length === 4 && last.every(Number.isFinite)) walker.goTo(last[0], last[1], last[2], last[3]);
  } catch { /* sin almacenamiento: se empieza en la plaza */ }
  setInterval(keep, 2000);
  addEventListener('pagehide', keep);
  document.addEventListener('visibilitychange', keep);

  // Quien abre un enlace compartido aparece en ese sitio (y manda sobre el último guardado).
  const shared = new URLSearchParams(location.search).get('p')?.split(',').map(Number);
  if (shared && shared.length >= 4 && shared.every(Number.isFinite)) {
    const [se, sn, yaw, pitch, aerial] = shared;
    walker.goTo(se, sn, yaw, Math.max(-1.45, Math.min(1.45, pitch)));
    walker.aerial = aerial === 1;
    history.replaceState(null, '', location.pathname); // al recargar se sigue desde donde se esté
  }

  for (const [id, action] of [['mapbtn', openMap], ['streets', openStreets], ['share', share]] as const)
    $(id).onclick = (ev) => { (ev.currentTarget as HTMLElement).blur(); action(); };
  for (const dlg of [mapDlg, streetDlg, $<HTMLDialogElement>('linkdlg')]) dlg.addEventListener('keydown', (ev) => ev.stopPropagation());
  addEventListener('keydown', (ev) => {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || document.querySelector('dialog[open]')) return;
    if (ev.code === 'KeyM') { ev.preventDefault(); openMap(); }
    if (ev.code === 'KeyB') { ev.preventDefault(); openStreets(); }
  });

  let drawn = '';
  function update() {
    const now = `${walker.e.toFixed(0)} ${walker.n.toFixed(0)} ${walker.yaw.toFixed(2)} ${walker.aerial} ${innerWidth}`;
    if (now === drawn) return;
    drawn = now;
    const [c, size] = clear(mini);
    if (!size) return;
    const side = walker.aerial ? NEAR * 2 : NEAR, k = size / (side * scale);
    c.setTransform(k, 0, 0, k, size / 2, size / 2);
    c.drawImage(base, -(walker.e + town.half) * scale, -(town.half - walker.n) * scale);
    arrow(c, size, walker.e, walker.n, side);
    chinchetas(c, size * 0.04, (e, n) => [size / 2 + ((e - walker.e) / side) * size, size / 2 - ((n - walker.n) / side) * size]);
  }
  /** Mapa con el mando: la mira está en el centro. */
  const map = {
    move: (dx: number, dy: number) => pan(cam.e + dx * cam.side * 0.7, cam.n - dy * cam.side * 0.7),
    zoom: (factor: number) => zoom(factor),
    go: () => {
      const g = negocio(cam.e, cam.n, 14);
      if (!g) walker.goTo(cam.e, cam.n);
      mapDlg.close();
      if (g) ver(g);
    },
  };
  return { update, toast, map };
}
