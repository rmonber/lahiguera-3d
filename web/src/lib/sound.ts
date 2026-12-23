/** Sonido ambiente sintetizado (sin ficheros): pasos, pájaros, grillos y campanadas a las horas. Es ambiente, no dato. */
import type { Walker } from './controls';
import { prefs } from './prefs';
import type { Surface, Town } from './town';

export function setupSound(walker: Walker, town: Town) {
  let ctx: AudioContext | null = null;
  let master: GainNode, meter: AnalyserNode, noise: AudioBuffer, pour: GainNode;
  let foot = 0, wasUp = false, bird = 0, cricket = 0;
  let ground: Surface = 'acera';
  let hour = new Date().getHours();

  function start() {
    // Sin un gesto previo del usuario el navegador no deja sonar (y lo avisa en la consola).
    if (!prefs.sound || navigator.userActivation?.hasBeenActive === false) return;
    if (ctx) return void (ctx.state === 'suspended' && !document.hidden && ctx.resume());
    ctx = new AudioContext();
    master = ctx.createGain();
    meter = ctx.createAnalyser();
    master.connect(meter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Lluvia: el mismo ruido en bucle, con el volumen a cero mientras no llueve.
    const drops = ctx.createBufferSource(), band = ctx.createBiquadFilter();
    drops.buffer = noise;
    drops.loop = true;
    band.type = 'bandpass';
    band.frequency.value = 1800;
    band.Q.value = 0.4;
    pour = ctx.createGain();
    pour.gain.value = 0;
    drops.connect(band).connect(pour).connect(master);
    drops.start();
    apply();
  }
  // El navegador solo deja sonar después de que el usuario toque algo.
  for (const ev of ['pointerup', 'keydown', 'click']) addEventListener(ev, start, { capture: true });
  document.addEventListener('visibilitychange', () => void (document.hidden ? ctx?.suspend() : ctx?.resume()));

  function apply() {
    if (!ctx) return start();
    master.gain.value = prefs.sound ? prefs.volume : 0;
    if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
  }

  /** Nota que sube en `attack` y se apaga en `length` segundos. */
  function tone(from: number, to: number, at: number, length: number, peak: number, pan = 0, attack = 0.01) {
    const c = ctx!, osc = c.createOscillator(), gain = c.createGain(), side = c.createStereoPanner();
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    side.pan.value = pan;
    osc.connect(gain).connect(side).connect(master);
    osc.start(at);
    osc.stop(at + length);
  }

  /** Trozo de ruido filtrado que se apaga: la base de todas las pisadas. */
  function grain(type: BiquadFilterType, freq: number, peak: number, length: number, delay = 0) {
    const c = ctx!, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    const t = c.currentTime + delay;
    src.buffer = noise;
    filter.type = type;
    filter.frequency.value = freq * (0.85 + Math.random() * 0.3); // ninguna pisada suena igual
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(gain).connect(master);
    src.start(t, Math.random() * 0.7, length + 0.02);
  }

  function step(peak: number, wet: boolean) {
    ground = town.surface(walker.e, walker.n);
    if (ground === 'asfalto') { // golpe sordo
      grain('lowpass', 550, peak * 1.2, 0.09);
      grain('bandpass', 1300, peak * 0.25, 0.03);
    } else if (ground === 'acera') { // suela contra losa: tacón y punta, más seco y agudo
      grain('lowpass', 380, peak, 0.06);
      grain('bandpass', 2400, peak * 0.9, 0.035);
      grain('bandpass', 1900, peak * 0.45, 0.03, 0.055);
    } else { // tierra y piedrecillas que crujen
      grain('lowpass', 300, peak * 0.9, 0.1);
      for (let i = 0; i < 6; i++)
        grain('bandpass', 2000 + Math.random() * 3000, peak * (0.2 + Math.random() * 0.4), 0.025, Math.random() * 0.13);
    }
    if (wet) grain('highpass', 2600, peak * 0.55, 0.2, 0.01); // chapoteo
  }

  let motor: { osc: OscillatorNode; filter: BiquadFilterNode; gain: GainNode; lfo: OscillatorNode; depth: GainNode } | null = null;
  let ticks = 0;
  /** Motor del ciclomotor o del todoterreno, y la carraca de la bici. */
  function engine(rain: number) {
    const c = ctx!, t = c.currentTime, v = Math.abs(walker.speed), ride = walker.aerial ? null : walker.ride;
    if (ride === 'bici' && Math.floor(walker.travel * 3) !== ticks) {
      ticks = Math.floor(walker.travel * 3);
      grain('highpass', 4500, 0.06, 0.015);
      if (rain) grain('highpass', 2600, 0.05, 0.1);
    }
    const on = ride === 'variant' || ride === 'santana';
    if (!motor) {
      if (!on) return;
      const osc = c.createOscillator(), filter = c.createBiquadFilter(), gain = c.createGain();
      const lfo = c.createOscillator(), depth = c.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      gain.gain.value = 0;
      lfo.type = 'square';
      lfo.connect(depth).connect(gain.gain); // el petardeo
      osc.connect(filter).connect(gain).connect(master);
      osc.start();
      lfo.start();
      motor = { osc, filter, gain, lfo, depth };
    }
    const two = ride === 'variant', level = !on ? 0 : two ? 0.07 : 0.16;
    motor.osc.frequency.setTargetAtTime(two ? 62 + v * 11 : 34 + (v % 6) * 4 + v * 1.5, t, 0.08);
    motor.filter.frequency.setTargetAtTime(two ? 900 + v * 90 : 220 + v * 20, t, 0.1);
    motor.lfo.frequency.setTargetAtTime(two ? 17 + v * 3 : 12 + v * 1.2, t, 0.1);
    motor.gain.gain.setTargetAtTime(level, t, 0.1);
    motor.depth.gain.setTargetAtTime(level * 0.6, t, 0.1);
  }

  function ring(strikes: number) {
    if (!ctx) return;
    for (let i = 0; i < strikes; i++) {
      const at = ctx.currentTime + 0.1 + i * 1.8;
      for (const [ratio, peak] of [[1, 0.16], [2, 0.08], [2.4, 0.06], [3, 0.04], [4.5, 0.02]])
        tone(392 * ratio, 392 * ratio, at, 3.2 / Math.sqrt(ratio), peak);
    }
  }

  function thunder() {
    if (!ctx || !prefs.sound) return;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    const t = ctx.currentTime + 0.4 + Math.random() * 2; // el sonido llega después que la luz
    src.buffer = noise;
    src.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 130;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.9, t + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + 3.6);
  }

  function update(night: number, rain = 0) {
    const now = new Date().getHours();
    const struck = now !== hour;
    hour = now;
    if (!ctx || !prefs.sound || ctx.state !== 'running') return;
    if (struck) ring(now % 12 || 12);
    pour.gain.setTargetAtTime(rain * 0.22, ctx.currentTime, 0.5);

    // Un golpe por cada medio ciclo del paso, y uno más fuerte al caer de un salto.
    const half = Math.floor(walker.stride / Math.PI), up = walker.air > 0;
    engine(rain);
    if (!walker.aerial && !walker.editing && !walker.ride) {
      if (wasUp && !up) step(0.5, rain > 0);
      else if (!up && half !== foot && walker.gait > 0.2) step(0.16 + 0.1 * Math.min(1, walker.gait - 0.2), rain > 0);
    }
    foot = half;
    wasUp = up;

    const t = ctx.currentTime;
    if (night < 0.5 && !rain && t > bird) {
      bird = t + (ground === 'tierra' ? 1 + Math.random() * 3 : 2 + Math.random() * 7);
      const base = 2400 + Math.random() * 1600, pan = Math.random() * 1.6 - 0.8;
      for (let i = 2 + Math.floor(Math.random() * 4); i > 0; i--)
        tone(base * (1 + Math.random() * 0.3), base * (0.8 + Math.random() * 0.6), t + i * 0.13, 0.09, 0.035, pan);
    }
    if (night >= 0.5 && !rain && t > cricket) {
      cricket = t + 0.55 + Math.random() * 0.3;
      for (let i = 0; i < 3; i++) tone(4300, 4300, t + i * 0.07, 0.05, 0.02, 0.4);
    }
  }

  return { apply, update, ring, thunder, get ground() { return ground; }, probe: () => ({ ctx, meter, gain: ctx ? master.gain.value : 0 }) };
}
