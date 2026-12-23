/** Primera persona: WASD + ratón en escritorio; joystick izquierdo + arrastre derecho en táctil. */
import type { PerspectiveCamera } from 'three';
import type { Town } from './town';

const EYE = 1.68, WALK = 3, RUN = 7;

export class Walker {
  e = 0; n = 0; yaw = 0; pitch = 0; aerial = false;
  private keys = new Set<string>();
  private stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 };
  private look = { id: -1, x: 0, y: 0 };
  private y = 0;
  private move = { x: 0, y: 0, v: 0 }; // dirección y velocidad suavizadas
  private stride = 0;
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private joy = document.getElementById('joy')!;

  constructor(private cam: PerspectiveCamera, private town: Town, el: HTMLElement) {
    [this.e, this.n, this.yaw] = town.spawn();
    this.y = town.height(this.e, this.n);
    cam.rotation.order = 'YXZ';
    addEventListener('keydown', (ev) => {
      this.keys.add(ev.code);
      if (ev.code === 'KeyV' && !ev.repeat) this.aerial = !this.aerial;
    });
    addEventListener('keyup', (ev) => this.keys.delete(ev.code));
    addEventListener('blur', () => this.keys.clear());

    el.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse') { lock(el); return; }
      el.setPointerCapture(ev.pointerId);
      if (ev.clientX < innerWidth / 2 && this.stick.id < 0)
        { this.stick = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: 0, y: 0 }; this.drawStick(); }
      else if (this.look.id < 0) this.look = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    });
    el.addEventListener('pointermove', (ev) => {
      if (document.pointerLockElement === el) {
        // Algunos navegadores dan saltos enormes sueltos con el ratón capturado: se ignoran.
        if (Math.abs(ev.movementX) < 300 && Math.abs(ev.movementY) < 300)
          this.turn(ev.movementX * 0.0022, ev.movementY * 0.0022);
      }
      else if (ev.pointerId === this.stick.id) {
        const dx = (ev.clientX - this.stick.x0) / 60, dy = (ev.clientY - this.stick.y0) / 60;
        const l = Math.max(1, Math.hypot(dx, dy));
        this.stick.x = dx / l; this.stick.y = dy / l;
        this.drawStick();
      } else if (ev.pointerId === this.look.id) {
        this.turn((ev.clientX - this.look.x) * 0.005, (ev.clientY - this.look.y) * 0.005);
        this.look.x = ev.clientX; this.look.y = ev.clientY;
      }
    });
    const end = (ev: PointerEvent) => {
      if (ev.pointerId === this.stick.id) {
        this.stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 };
        this.joy.hidden = true;
      }
      if (ev.pointerId === this.look.id) this.look.id = -1;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  private drawStick() {
    const { x0, y0, x, y } = this.stick;
    this.joy.hidden = false;
    this.joy.style.transform = `translate(${x0}px, ${y0}px)`;
    (this.joy.firstElementChild as HTMLElement).style.transform = `translate(${x * 40}px, ${y * 40}px)`;
  }

  private turn(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy));
  }

  update(dt: number) {
    const k = (...c: string[]) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    let sx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x;
    let sy = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - this.stick.y;
    const l = Math.hypot(sx, sy);
    if (l > 1) { sx /= l; sy /= l; }
    // El joystick a fondo también corre.
    const run = k('ShiftLeft', 'ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.95;
    // Arrancar y frenar poco a poco. Se suaviza respecto a la vista, así al girar no se patina.
    const soft = 1 - Math.exp(-dt * 10);
    const m = this.move;
    m.x += (sx - m.x) * soft; m.y += (sy - m.y) * soft;
    m.v += ((this.aerial ? 45 : run ? RUN : WALK) - m.v) * soft;
    const v = m.v * dt;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const de = (m.x * c - m.y * s) * v, dn = (m.x * s + m.y * c) * v;

    if (this.aerial) {
      const lim = this.town.half - 20;
      this.e = Math.max(-lim, Math.min(lim, this.e + de));
      this.n = Math.max(-lim, Math.min(lim, this.n + dn));
      this.y += (this.town.height(this.e, this.n) + 110 - this.y) * Math.min(1, dt * 4);
      this.cam.position.set(this.e, this.y + EYE, -this.n);
      this.cam.rotation.set(Math.min(this.pitch, 0) - 0.55, this.yaw, 0);
      return;
    }
    if (this.town.blocked(this.e, this.n)) [this.e, this.n] = this.free(); // al bajar sobre un tejado
    const e0 = this.e, n0 = this.n;
    const steps = Math.max(1, Math.ceil(Math.hypot(de, dn) / 0.12)); // pasos cortos para no atravesar muros
    for (let i = 0; i < steps; i++) {
      const [e, n] = this.town.slide(this.e + de / steps, this.n + dn / steps);
      if (this.town.blocked(e, n, 0.34)) break;
      this.e = e; this.n = n;
    }
    this.y += (this.town.height(this.e, this.n) - this.y) * Math.min(1, dt * 12);
    // Vaivén al andar, según lo que de verdad se avanza (contra una pared no hay).
    const done = Math.hypot(this.e - e0, this.n - n0);
    this.stride += done * (run ? 2.6 : 4);
    const bob = this.calm ? 0 : Math.sin(this.stride) * 0.03 * Math.min(1, done / (dt * WALK || 1));
    this.cam.position.set(this.e, this.y + EYE + bob, -this.n);
    this.cam.rotation.set(this.pitch, this.yaw, 0);
  }

  private free(): [number, number] {
    for (let r = 1; r < 120; r++)
      for (let a = 0; a < 6.28; a += 0.3) {
        const e = this.e + r * Math.cos(a), n = this.n + r * Math.sin(a);
        if (!this.town.blocked(e, n)) return [e, n];
      }
    const [e, n] = this.town.spawn();
    return [e, n];
  }
}

/** Captura el ratón sin la aceleración del sistema; si el navegador no lo admite, de la forma normal. */
function lock(el: HTMLElement) {
  if (document.pointerLockElement === el) return;
  const p = el.requestPointerLock?.({ unadjustedMovement: true }) as Promise<void> | undefined;
  p?.catch?.((err) => { if (err.name === 'NotSupportedError') el.requestPointerLock(); });
}
