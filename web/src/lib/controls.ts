/** Primera persona: WASD + ratón en escritorio; joystick izquierdo + arrastre derecho en táctil; mando en gamepad.ts. */
import type { PerspectiveCamera } from 'three';
import { prefs, save } from './prefs';
import type { Town } from './town';
import { VEHICLES, type RideId } from './vehicles';

const BACK = 3.2; // m
const EYE = 1.68, WALK = 3, RUN = 7;
const JUMP = 3.4, GRAVITY = 9.8; // salto de unos 60 cm

export class Walker {
  e = 0; n = 0; yaw = 0; pitch = 0; aerial = false;
  private keys = new Set<string>();
  /** Mando (gamepad.ts): x a la derecha, y hacia delante. */
  pad: { x: number; y: number; run: boolean } | null = null;
  /** Vehículo: cuál, hacia dónde apunta, velocidad (m/s) y lo necesario para dibujarlo. */
  ride: RideId | null = null;
  heading = 0; speed = 0; steer = 0; travel = 0; pedal = 0; tilt = 0; roll = 0;
  private looked = 0; // cuándo se movió la vista por última vez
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
    if (!this.aerial && !this.ride && this.air === 0) this.rise = JUMP;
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
    if (this.ride && !this.mount(this.ride)) this.ride = null;
  }

  /** ¿Cabe el vehículo ahí, mirando hacia `h`? Se comprueban morro, centro y cola. */
  private fits(id: RideId, e: number, n: number, h: number) {
    const v = VEHICLES[id], fe = -Math.sin(h), fn = Math.cos(h);
    return [0, v.half, -v.half].every((k) => !this.town.blocked(e + fe * k, n + fn * k, v.rad * 0.92));
  }

  /** Sube a un vehículo (o baja, con `null`). Si no cabe aquí, lo saca a la calle más cercana. */
  mount(id: RideId | null) {
    this.aerial = false;
    this.speed = this.steer = this.roll = 0;
    this.air = this.rise = 0;
    if (!id) {
      const was = this.ride;
      this.ride = null;
      this.tilt = 0;
      if (!was) return true;
      const off = VEHICLES[was].rad + 0.45, c = Math.cos(this.heading), s = Math.sin(this.heading);
      // Por la izquierda, como en España; si no, por la derecha o donde quepa.
      const side = [-off, off].find((k) => !this.town.blocked(this.e + c * k, this.n + s * k));
      if (side !== undefined) { this.e += c * side; this.n += s * side; }
      return true;
    }
    let pose: [number, number, number] | null = this.fits(id, this.e, this.n, this.yaw) ? [this.e, this.n, this.yaw] : null;
    if (!pose) {
      let best = 60;
      for (const r of this.town.roads)
        for (let i = 2; i < r.pts.length; i += 2) {
          const ax = r.pts[i - 2], ay = r.pts[i - 1], dx = r.pts[i] - ax, dy = r.pts[i + 1] - ay;
          const len = Math.hypot(dx, dy);
          for (let t = 0; t <= len; t += 1.5) {
            const e = ax + (dx * t) / (len || 1), n = ay + (dy * t) / (len || 1), d = Math.hypot(e - this.e, n - this.n);
            if (d >= best) continue;
            // En el sentido más parecido a donde se mira.
            const along = Math.atan2(-dx, dy);
            const h = Math.cos(along - this.yaw) >= 0 ? along : along + Math.PI;
            if (this.fits(id, e, n, h)) { best = d; pose = [e, n, h]; }
          }
        }
    }
    if (!pose) return false;
    [this.e, this.n] = pose;
    this.heading = this.yaw = pose[2];
    this.pitch = -0.12;
    this.y = this.town.height(this.e, this.n);
    this.ride = id;
    return true;
  }

  /** Conducir: adelante y atrás acelera o frena, izquierda y derecha tuercen. */
  private drive(dt: number, sx: number, sy: number, boost: boolean) {
    const v = VEHICLES[this.ride!];
    const off = this.town.surface(this.e, this.n) === 'tierra' && this.ride !== 'santana' ? 0.65 : 1;
    // Las dos ruedas no tienen marcha atrás: atrás solo frena.
    const two = this.ride !== 'santana';
    const want = sy > 0.05 ? sy * (boost ? v.boost : v.max) * off
      : sy < -0.05 ? (two || this.speed > 0.3 ? 0 : sy * 2) : 0;
    const braking = sy < -0.05 && this.speed > 0.3;
    const rate = (braking ? 10 : Math.abs(sy) > 0.05 ? v.acc : 1.5) * dt;
    this.speed += Math.max(-rate, Math.min(rate, want - this.speed));
    this.steer += (sx - this.steer) * Math.min(1, dt * 6);

    // El todoterreno parado no tuerce (y marcha atrás, al revés). Las dos ruedas sí, empujando con los pies:
    // como no tienen marcha atrás, es la forma de salir de una pared.
    const grip = Math.max(-1, Math.min(1, this.speed / 2.5));
    const turn = -this.steer * v.turn * dt * (two ? Math.max(0.4, grip) : grip);
    if (turn) {
      const h = this.heading + turn;
      let e = this.e, n = this.n;
      if (two) // al girar junto a una fachada, se aparta lo justo
        for (const k of [v.half, 0, -v.half]) {
          const he = -Math.sin(h) * k, hn = Math.cos(h) * k;
          const [pe, pn] = this.town.slide(e + he, n + hn, v.rad);
          e = pe - he; n = pn - hn;
        }
      if (this.fits(this.ride!, e, n, h)) {
        this.e = e; this.n = n;
        this.heading = h;
        this.yaw += turn;
      }
    }
    const fe = -Math.sin(this.heading), fn = Math.cos(this.heading);
    const d = this.speed * dt, e0 = this.e, n0 = this.n;
    const steps = Math.max(1, Math.ceil(Math.abs(d) / 0.12));
    for (let i = 0; i < steps; i++) {
      let e = this.e + (fe * d) / steps, n = this.n + (fn * d) / steps;
      // Morro, centro y cola se apartan de las fachadas: así se resbala en vez de clavarse.
      for (const k of [v.half, 0, -v.half]) {
        const [pe, pn] = this.town.slide(e + fe * k, n + fn * k, v.rad);
        e = pe - fe * k; n = pn - fn * k;
      }
      if (!this.fits(this.ride!, e, n, this.heading)) { this.speed = 0; break; }
      this.e = e; this.n = n;
    }
    const done = Math.hypot(this.e - e0, this.n - n0) * Math.sign(this.speed);
    this.travel += done;
    if (this.ride === 'bici' && sy > 0.05) this.pedal += done * 2.1;
    this.roll = this.ride === 'santana' ? 0 : -this.steer * Math.min(0.28, Math.abs(this.speed) * 0.03);
    this.y += (this.town.height(this.e, this.n) - this.y) * Math.min(1, dt * 14);
    const k = v.half + 0.1;
    const slope = Math.atan2(this.town.height(this.e + fe * k, this.n + fn * k) - this.town.height(this.e - fe * k, this.n - fn * k), 2 * k);
    this.tilt += (slope - this.tilt) * Math.min(1, dt * 8);
    this.gait = 0;

    // Si no se mueve la vista, vuelve sola a mirar adelante.
    if (Math.abs(this.speed) > 1 && performance.now() - this.looked > 1500) {
      const gap = Math.atan2(Math.sin(this.heading - this.yaw), Math.cos(this.heading - this.yaw));
      this.yaw += gap * Math.min(1, dt * 2);
    }
    if (prefs.third) return this.follow(dt, v.chase);
    const [x, up, z] = v.eye, c = Math.cos(this.heading), s = Math.sin(this.heading);
    this.reach = 0;
    this.cam.position.set(this.e + c * x - fe * z, this.y + up - z * Math.sin(this.tilt), -(this.n + s * x - fn * z));
    this.cam.rotation.set(this.pitch + this.tilt * Math.cos(this.yaw - this.heading), this.yaw, 0);
  }

  /** Suelta las teclas (al abrir un panel no llega el keyup). */
  release() {
    this.keys.clear();
    this.air = this.rise = 0;
    this.move.x = this.move.y = this.gait = this.speed = 0;
  }

  private drawStick() {
    const { x0, y0, x, y } = this.stick;
    this.joy.hidden = false;
    this.joy.style.transform = `translate(${x0}px, ${y0}px)`;
    (this.joy.firstElementChild as HTMLElement).style.transform = `translate(${x * 40}px, ${y * 40}px)`;
  }

  turn(dx: number, dy: number) {
    this.looked = performance.now();
    this.yaw -= dx;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy));
  }

  update(dt: number) {
    if (this.ride && this.aerial) { this.ride = null; this.speed = this.tilt = this.roll = 0; }
    if (this.editing) {
      this.gait = this.air = this.rise = this.speed = 0;
      return this.front();
    }
    const k = (...c: string[]) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    let sx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x + (this.pad?.x ?? 0);
    let sy = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - this.stick.y + (this.pad?.y ?? 0);
    const l = Math.hypot(sx, sy);
    if (l > 1) { sx /= l; sy /= l; }
    // El joystick a fondo también corre.
    const run = k('ShiftLeft', 'ShiftRight') || this.pad?.run || Math.hypot(this.stick.x, this.stick.y) > 0.95;
    if (this.ride) return this.drive(dt, sx, sy, !!k('ShiftLeft', 'ShiftRight') || !!this.pad?.run || -this.stick.y > 0.95);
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
  private follow(dt: number, back = BACK) {
    const flat = Math.cos(this.pitch);
    const fe = -Math.sin(this.yaw) * flat, fn = Math.cos(this.yaw) * flat, fy = Math.sin(this.pitch);
    let free = 0;
    while (free < back && !this.town.blocked(this.e - fe * (free + 0.15), this.n - fn * (free + 0.15), 0.2)) free += 0.15;
    // Si hay pared se acerca de golpe; al apartarse de ella se aleja poco a poco.
    this.reach = free < this.reach ? free : this.reach + (free - this.reach) * Math.min(1, dt * 5);
    const e = this.e - fe * this.reach, n = this.n - fn * this.reach;
    const y = this.y + this.air + (this.ride ? 2.1 : 1.75) - fy * this.reach;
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
