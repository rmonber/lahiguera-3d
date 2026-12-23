/** Sonido ambiente sintetizado (sin ficheros): pasos, pájaros, grillos y campanadas a las horas. Es ambiente, no dato. */
import type { Walker } from './controls';
import { prefs } from './prefs';

export function setupSound(walker: Walker) {
  let ctx: AudioContext | null = null;
  let master: GainNode, meter: AnalyserNode, noise: AudioBuffer, pour: GainNode;
  let foot = 0, wasUp = false, bird = 0, cricket = 0;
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

  function step(peak: number) {
    const c = ctx!, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain(), t = c.currentTime;
    src.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.value = 500 + Math.random() * 300;
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    src.connect(filter).connect(gain).connect(master);
    src.start(t, Math.random() * 0.8, 0.12);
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
    if (!walker.aerial && !walker.editing) {
      if (wasUp && !up) step(0.5);
      else if (!up && half !== foot && walker.gait > 0.2) step(0.16 + 0.1 * Math.min(1, walker.gait - 0.2));
    }
    foot = half;
    wasUp = up;

    const t = ctx.currentTime;
    if (night < 0.5 && !rain && t > bird) {
      bird = t + 2 + Math.random() * 6;
      const base = 2400 + Math.random() * 1600, pan = Math.random() * 1.6 - 0.8;
      for (let i = 2 + Math.floor(Math.random() * 4); i > 0; i--)
        tone(base * (1 + Math.random() * 0.3), base * (0.8 + Math.random() * 0.6), t + i * 0.13, 0.09, 0.035, pan);
    }
    if (night >= 0.5 && !rain && t > cricket) {
      cricket = t + 0.55 + Math.random() * 0.3;
      for (let i = 0; i < 3; i++) tone(4300, 4300, t + i * 0.07, 0.05, 0.02, 0.4);
    }
  }

  return { apply, update, ring, thunder, probe: () => ({ ctx, meter, gain: ctx ? master.gain.value : 0 }) };
}
