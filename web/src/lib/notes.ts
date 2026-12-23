/** Notas de corrección. SOLO EN DESARROLLO: main.ts lo importa bajo import.meta.env.DEV.
 *  Tecla N (o botón «Nota»): guarda dónde estás, qué miras, una captura y un texto en web/notas/. */
import * as THREE from 'three';
import type { Walker } from './controls';
import type { Building, Town } from './town';

interface Ctx {
  town: Town; walker: Walker; renderer: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera;
}

function inside(b: Building, e: number, n: number) {
  let odd = false;
  for (const r of b.rings)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > n !== r[j + 1] > n && e < ((r[j] - r[i]) * (n - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i])
        odd = !odd;
  return odd;
}

/** Cota media del terreno y del alero, igual que en build.ts. */
function levels(t: Town, b: Building) {
  let sum = 0, cnt = 0;
  for (const r of b.rings)
    for (let i = 0; i < r.length; i += 2, cnt++) sum += t.height(r[i], r[i + 1]);
  return [sum / cnt, sum / cnt + (b.eave || b.floors * 3)];
}

/** Primer edificio que corta la mirada (hasta 600 m), o -1. */
function lookingAt(t: Town, cam: THREE.Camera) {
  const d = cam.getWorldDirection(new THREE.Vector3()), p = cam.position.clone();
  const boxes = t.buildings.map((b) => {
    const box = new THREE.Box2(), v = new THREE.Vector2();
    for (let i = 0; i < b.rings[0].length; i += 2) box.expandByPoint(v.set(b.rings[0][i], b.rings[0][i + 1]));
    return box;
  });
  const q = new THREE.Vector2();
  for (let s = 0; s < 600; s += 0.5) {
    p.copy(cam.position).addScaledVector(d, s);
    q.set(p.x, -p.z);
    if (p.y < t.height(q.x, q.y)) break;
    for (let i = 0; i < boxes.length; i++)
      if (boxes[i].containsPoint(q) && inside(t.buildings[i], q.x, q.y) && p.y < levels(t, t.buildings[i])[1] + 1)
        return i;
  }
  return -1;
}

function outline(t: Town, b: Building) {
  const [ground, top] = levels(t, b), pts: number[] = [];
  for (const r of b.rings)
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length;
      pts.push(r[i], top, -r[i + 1], r[j], top, -r[j + 1], r[i], ground, -r[i + 1], r[i], top, -r[i + 1]);
    }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffd400', depthTest: false, fog: false }));
  l.renderOrder = 1;
  return l;
}

export function setupNotes({ town, walker, renderer, scene, cam }: Ctx) {
  const dlg = document.createElement('dialog');
  dlg.id = 'nota';
  dlg.innerHTML = `<form method="dialog">
    <p id="nota-donde"></p>
    <textarea rows="4" placeholder="¿Qué hay que corregir?" aria-label="Texto de la nota" required></textarea>
    <p id="nota-estado" role="status"></p>
    <div><button value="no" formnovalidate>Cancelar</button> <button value="si">Guardar</button></div>
  </form>`;
  const css = document.createElement('style');
  css.textContent = `#nota { margin: auto; width: min(92vw, 420px); border: 0; border-radius: 10px; padding: 16px;
    background: #1f2933; color: #fff; } #nota::backdrop { background: #0004; }
    #nota textarea { width: 100%; margin: 10px 0; padding: 8px; font: inherit; }
    #nota div { display: flex; justify-content: flex-end; gap: 8px; } #nota button { background: #3e4c59; }`;
  const open = document.createElement('button');
  open.type = 'button';
  open.textContent = 'Nota (N)';
  document.querySelector('nav')!.append(open);
  document.head.append(css);
  document.body.append(dlg);

  const form = dlg.querySelector('form')!, text = dlg.querySelector('textarea')!;
  const where = dlg.querySelector('#nota-donde')!, status = dlg.querySelector('#nota-estado')!;
  let note: object, mark: THREE.LineSegments | null = null;

  function show() {
    if (dlg.open) return;
    document.exitPointerLock?.();
    const id = lookingAt(town, cam), b = town.buildings[id];
    if (b) scene.add((mark = outline(town, b)));
    renderer.render(scene, cam); // la captura hay que leerla en la misma tarea que el dibujo
    const image = renderer.domElement.toDataURL('image/jpeg', 0.85);
    const street = town.street(walker.e, walker.n);
    const utm = (e: number, n: number) => [+(town.origin[0] + e).toFixed(1), +(town.origin[1] + n).toFixed(1)];
    let building = null;
    if (b) {
      let e = 0, n = 0;
      const r = b.rings[0];
      for (let i = 0; i < r.length; i += 2) { e += r[i]; n += r[i + 1]; }
      building = { id, utm: utm((e * 2) / r.length, (n * 2) / r.length), floors: b.floors, eave: +b.eave.toFixed(1),
        rise: +b.rise.toFixed(1), street: town.street((e * 2) / r.length, (n * 2) / r.length) };
    }
    note = {
      date: new Date().toISOString(), street, utm: utm(walker.e, walker.n),
      yaw: +walker.yaw.toFixed(3), pitch: +walker.pitch.toFixed(3), aerial: walker.aerial, building, image,
    };
    where.textContent = `${street || 'Sin calle'} · ` +
      (building ? `edificio ${id} (marcado en amarillo), ${b.floors} planta(s)` : 'sin edificio delante');
    status.textContent = '';
    text.value = '';
    dlg.showModal();
  }

  form.addEventListener('submit', async (ev) => {
    if ((ev.submitter as HTMLButtonElement).value !== 'si') return;
    ev.preventDefault();
    status.textContent = 'Guardando…';
    try {
      const r = await fetch('/__notas', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...note, text: text.value }),
      });
      if (!r.ok) throw new Error(`${r.status}`);
      dlg.close();
    } catch (err) {
      status.textContent = `No se pudo guardar (${(err as Error).message}). El texto sigue aquí.`;
    }
  });
  dlg.addEventListener('close', () => {
    if (mark) { scene.remove(mark); mark.geometry.dispose(); mark = null; }
  });
  dlg.addEventListener('keydown', (ev) => ev.stopPropagation()); // escribir no debe mover al paseante
  open.onclick = show;
  addEventListener('keydown', (ev) => {
    if (ev.code === 'KeyN' && !ev.repeat && !dlg.open) { ev.preventDefault(); show(); }
  });
}
