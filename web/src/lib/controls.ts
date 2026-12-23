/** Primera persona: WASD + ratón en escritorio; joystick izquierdo + arrastre derecho en táctil. */
import type { PerspectiveCamera } from 'three';
import { prefs, save } from './prefs';
import type { Town } from './town';

const BACK = 3.2; // m
const EYE = 1.68, WALK = 3, RUN = 7;
const JUMP = 3.4, GRAVITY = 9.8; // salto de unos 60 cm

export class Walker {
  e = 0; n = 0; yaw = 0; pitch = 0; aerial = false;
  private keys = new Set<string>();
  private stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 };
  private look = { id: -1, x: 0, y: 0 };
  private y = 0;
  /** Para dibujar el cuerpo: fase del paso y ritmo (1 = andando). */
  stride = 0;
  gait = 0;
  get feet() { return this.y + this.air; }
  /** Altura sobre el suelo y velocidad vertical durante un salto. */
  air = 0;
  private rise = 0;
  jump() {
    if (!this.aerial && this.air === 0) this.rise = JUMP;
  }
  private move = { x: 0, y: 0, v: 0 }; // dirección y velocidad suavizadas
  private reach = 0; // distancia de la cámara en tercera persona
  get distance() { return this.reach; }
  editing = false; // en el vestuario, la cámara mira al personaje de frente
  private front(): void {
    // Delante del personaje; si ahí hay una fachada, desde el lado más despejado.
    const want = innerWidth < innerHeight ? 3.6 : 2.5;
    let best = 0, angle = this.yaw;
    for (const turn of [0, 0.6, -0.6, 1.3, -1.3, Math.PI]) {
      const a = this.yaw + turn;
      let free = 0;
      while (free < want && !this.town.blocked(this.e - Math.sin(a) * (free + 0.15), this.n + Math.cos(a) * (free + 0.15), 0.15)) free += 0.15;
      if (free > best + 0.3) { best = free; angle = a; }
      if (best >= want) break;
    }
    this.cam.position.set(this.e - Math.sin(angle) * best, this.y + 1.15, -(this.n + Math.cos(angle) * best));
    this.cam.rotation.set(0, angle + Math.PI, 0);
  }
  private joy = document.getElementById('joy')!;

  constructor(private cam: PerspectiveCamera, private town: Town, el: HTMLElement) {
    [this.e, this.n, this.yaw] = town.spawn();
    this.y = town.height(this.e, this.n);
    cam.rotation.order = 'YXZ';
    addEventListener('keydown', (ev) => {
      if ((ev.target as Element).closest?.('dialog')) return; // escribiendo en un panel
      if (ev.code === 'Space') {
        ev.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur(); // que no pulse el último botón usado
        if (!ev.repeat) this.jump();
      }
      this.keys.add(ev.code);
      if (ev.code === 'KeyV' && !ev.repeat) this.aerial = !this.aerial;
      if (ev.code === 'KeyT' && !ev.repeat) { prefs.third = !prefs.third; save(); }
    });
    addEventListener('keyup', (ev) => this.keys.delete(ev.code));
    addEventListener('blur', () => this.keys.clear());
    document.getElementById('jump')!.addEventListener('pointerdown', () => this.jump());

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
          this.turn(ev.movementX * 0.0022 * prefs.sens, ev.movementY * 0.0022 * prefs.sens);
      }
      else if (ev.pointerId === this.stick.id) {
        const dx = (ev.clientX - this.stick.x0) / 60, dy = (ev.clientY - this.stick.y0) / 60;
        const l = Math.max(1, Math.hypot(dx, dy));
        this.stick.x = dx / l; this.stick.y = dy / l;
        this.drawStick();
      } else if (ev.pointerId === this.look.id) {
        this.turn((ev.clientX - this.look.x) * 0.005 * prefs.sens, (ev.clientY - this.look.y) * 0.005 * prefs.sens);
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

  /** Salta a un punto (mapa, buscador de calles o enlace compartido). */
  goTo(e: number, n: number, yaw = this.yaw, pitch = 0) {
    const lim = this.town.half - 20;
    this.e = Math.max(-lim, Math.min(lim, e));
    this.n = Math.max(-lim, Math.min(lim, n));
    this.yaw = yaw; this.pitch = pitch; this.aerial = false;
    if (this.town.blocked(this.e, this.n)) [this.e, this.n] = this.free();
    this.y = this.town.height(this.e, this.n);
    this.release();
  }

  /** Suelta las teclas (al abrir un panel no llega el keyup). */
  release() {
    this.keys.clear();
    this.air = this.rise = 0;
    this.move.x = this.move.y = this.gait = 0;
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
    if (this.editing) {
      this.gait = this.air = this.rise = 0;
      return this.front();
    }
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
      this.gait = 0;
      this.air = this.rise = 0;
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
    // El paso y el vaivén dependen de lo que de verdad se avanza (contra una pared no hay).
    const done = Math.hypot(this.e - e0, this.n - n0);
    this.gait += ((dt ? done / dt / WALK : 0) - this.gait) * soft;
    if (this.air > 0 || this.rise > 0) {
      this.air += this.rise * dt - (GRAVITY * dt * dt) / 2;
      this.rise -= GRAVITY * dt;
      if (this.air <= 0) this.air = this.rise = 0; // al suelo
    }
    this.stride += done * (this.gait > 1.5 ? 2.8 : 4);
    const bob = !prefs.bob || prefs.third || this.air ? 0 : Math.cos(this.stride * 2) * 0.022 * Math.min(1, this.gait);
    if (prefs.third) return this.follow(dt);
    this.reach = 0;
    this.cam.position.set(this.e, this.y + this.air + EYE + bob, -this.n);
    this.cam.rotation.set(this.pitch, this.yaw, 0);
  }

  /** Tercera persona: la cámara va detrás y se acerca para no meterse en las casas. */
  private follow(dt: number) {
    const flat = Math.cos(this.pitch);
    const fe = -Math.sin(this.yaw) * flat, fn = Math.cos(this.yaw) * flat, fy = Math.sin(this.pitch);
    let free = 0;
    while (free < BACK && !this.town.blocked(this.e - fe * (free + 0.15), this.n - fn * (free + 0.15), 0.2)) free += 0.15;
    // Si hay pared se acerca de golpe; al apartarse de ella se aleja poco a poco.
    this.reach = free < this.reach ? free : this.reach + (free - this.reach) * Math.min(1, dt * 5);
    const e = this.e - fe * this.reach, n = this.n - fn * this.reach;
    const y = this.y + this.air + 1.75 - fy * this.reach;
    this.cam.position.set(e, Math.max(y, this.town.height(e, n) + 0.3), -n);
    this.cam.rotation.set(this.pitch - 0.08, this.yaw, 0);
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
