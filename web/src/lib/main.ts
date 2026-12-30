import * as THREE from 'three';
import { buildAmbient } from './ambient';
import { buildBody } from './body';
import { buildTerrain, buildTown, buildTrees } from './build';
import { Walker } from './controls';
import { LUCES } from './fachada';
import { lampLight } from './lamplight';
import { fx, realism } from './realismo';
import { setupGamepad } from './gamepad';
import { buildLife } from './life';
import { setupMenu } from './menu';
import { setupPhoto } from './photo';
import { LOCALES, prepararLocales } from './locales';
import { paradas, prepararNegocios, setupNegocios } from './negocios';
import { buildPlaces } from './places';
import { buildAmargura, prepararAmargura } from './amargura';
import { levelStreets, simplify } from './rasante';
import { buildPlaza, levelPlaza } from './plaza';
import { prefs, save } from './prefs';
import { setupPWA } from './pwa';
import { setupSound } from './sound';
import { setupWardrobe } from './wardrobe';
import { buildSky } from './sky';
import { moon, sun } from './sun';
import { setupWeather } from './weather';
import { Town } from './town';
import { setupUI } from './ui';
import { buildVehicles, setupGarage } from './vehicles';

const $ = (id: string) => document.getElementById(id)!;
const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const MODES = ['Hora real', 'Mediodía', 'Atardecer', 'Noche'];

/** La fecha que se pinta en cada modo: siempre el cielo de hoy, a otra hora. */
function moment(mode: number) {
  const d = new Date();
  if (mode === 1) d.setUTCHours(11, 0, 0, 0);
  if (mode === 3) d.setUTCHours(22, 0, 0, 0);
  if (mode === 2) {
    d.setUTCHours(12, 0, 0, 0);
    while (sun(d).alt > 0.06) d.setTime(d.getTime() + 300_000);
  }
  return d;
}
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export async function start() {
  const canvas = $('view') as HTMLCanvasElement;
  const touch = matchMedia('(pointer: coarse)').matches;
  const town = await Town.load('/data/town.bin');
  levelStreets(town);
  levelPlaza(town);
  prepararAmargura(town);
  prepararNegocios(town);
  prepararLocales(town);
  simplify(town);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; // se activan o no en la luz (ajustes)
  renderer.shadowMap.autoUpdate = false; // se recalculan solo cuando algo cambia
  const scene = new THREE.Scene();
  const fog = (scene.fog = new THREE.Fog('#fff', 150, 900));
  const cam = new THREE.PerspectiveCamera(70, 1, 0.1, 2500);

  const { group, litMat, detail } = buildTown(town);
  scene.add(group, buildTerrain(town, touch ? 2048 : 4096), buildTrees(town));

  const ambient = buildAmbient(town, touch);
  scene.add(ambient.group);

  const hemi = new THREE.HemisphereLight();
  const key = new THREE.DirectionalLight();
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 500 });
  key.shadow.normalBias = 0.15;
  scene.add(hemi, key, key.target);

  const life = buildLife(town); // antes que el paseante: los coches aparcados son obstáculos
  scene.add(life.group);
  const places = buildPlaces(town); // bancos y piscinas también son obstáculos
  scene.add(places.group);
  const plaza = buildPlaza(town);
  scene.add(plaza.group);
  const amargura = buildAmargura(town);
  scene.add(amargura.group);
  const walker = new Walker(cam, town, canvas);
  const body = buildBody();
  scene.add(body.group);
  const vehicles = buildVehicles();
  scene.add(vehicles.group);
  const lamps = lampLight(town, [...ambient.heads, ...plaza.heads, ...amargura.heads, ...LOCALES.flatMap((f) => f.bombillas ?? [])], LUCES);
  lamps.apply(scene);
  const dir = new THREE.Vector3();
  const ui = setupUI(town, walker, touch, [...places.spots, ...paradas(town)].sort((a, b) => a.name.localeCompare(b.name, 'es')), (g) => negocios.ver(g));
  const negocios = setupNegocios(town, walker);
  let mode = MODES[prefs.hour] ? prefs.hour : 0, night = 0, fade = 0;
  $('time').textContent = MODES[mode];
  const sound = setupSound(walker, town);
  const garage = setupGarage(walker, ui.toast);
  const heavens = buildSky(touch);
  scene.add(heavens.group);
  const real = realism(heavens.uniforms);
  real.apply(scene, LUCES);
  const weather = setupWeather(() => light());

  function light() {
    const d = moment(mode), s = sun(d), m = moon(d), w = weather.now;
    const { alt, az } = s;
    const day = clamp((alt + 0.1) / 0.3); // 0 noche, 1 día
    const warm = day * (1 - clamp(alt / 0.5));
    fog.color.copy(heavens.set(d, s, m, w));
    hemi.color.copy(mix('#5c7299', '#dcebff', day).lerp(new THREE.Color('#c3c9d1'), w.cloud * day));
    hemi.groundColor.copy(mix('#1a1d28', '#a08c68', day));
    hemi.intensity = 0.55 + day * 1.15 - w.cloud * 0.2 * day - (w.storm ? 0.35 : 0);
    // La luz principal es el Sol; de noche, la Luna (más clara cuanto más llena) o un resto desde arriba.
    const sunUp = alt > -0.05, moonUp = m.alt > 0.02;
    const a = sunUp ? Math.max(alt, 0.06) : moonUp ? Math.max(m.alt, 0.15) : 1.2, z = sunUp ? az : moonUp ? m.az : 2.4;
    dir.set(Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a));
    key.color.copy(mix('#8fa8d8', '#fff3df', day).lerp(new THREE.Color('#ff9d5c'), warm * 0.6));
    const moonlight = moonUp ? 0.15 + 0.45 * m.lit : 0.12;
    key.intensity = (moonlight * (1 - day) + day * 2.55) * (1 - 0.8 * w.cloud);
    night = 1 - day;
    litMat.emissiveIntensity = night * 1.4;
    ambient.night(night);
    lamps.night(night);
    real.light(night, w.rain);
    plaza.night?.(night);
    amargura.night(night);
    for (const f of LOCALES) f.night?.(night);
    fade = Math.max(w.fog, (w.rain + w.snow) * 0.35);
    $('weather').textContent = prefs.weather === 'real' ? w.label : '';
    renderer.shadowMap.needsUpdate = true;
  }
  light();
  setInterval(light, 30_000);

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  /** Aplica los ajustes del menú. */
  const forced = new URLSearchParams(location.search).has('fps');
  let stats: HTMLElement | null = null;
  function apply() {
    const top = { baja: 1, media: touch ? 1.5 : 2, alta: 3 }[prefs.quality] ?? 2;
    renderer.setPixelRatio(prefs.quality === 'baja' ? Math.min(devicePixelRatio, top) * 0.75 : Math.min(devicePixelRatio, top));
    fx.value = prefs.fx && prefs.quality !== 'baja' ? 1 : 0;
    key.castShadow = prefs.shadows;
    renderer.shadowMap.needsUpdate = true;
    cam.fov = prefs.fov;
    void weather.refresh();
    light();
    sound.apply();
    resize();
    $('stats').hidden = !(prefs.fps || forced);
    stats = $('stats').hidden ? null : $('stats');
  }
  apply();
  const wardrobe = setupWardrobe(walker, body.dress);
  setupMenu(walker, canvas, apply, wardrobe);
  setupPhoto({ town, walker, renderer, scene, cam, touch });
  setupPWA();
  $('mutebtn').onclick = (ev) => {
    (ev.currentTarget as HTMLElement).blur();
    prefs.sound = !prefs.sound;
    save();
    sound.apply();
  };

  // En pantallas pequeñas solo quedan a la vista lo básico; el resto pasa al menú.
  const small = matchMedia('(pointer: coarse), (max-width: 700px)');
  const extras = ['time', 'streets', 'share'].map($);
  function place() {
    if (small.matches) $('extras').append(...extras);
    else {
      $('view3').before(extras[0]);
      $('mutebtn').before(extras[1], extras[2]);
    }
  }
  small.addEventListener('change', place);
  place();
  // Antes de que actúe el botón, se cierra el menú.
  $('extras').addEventListener('click', () => ($('menu') as HTMLDialogElement).close(), { capture: true });

  // Primera visita: presentación, después el personaje y a pasear.
  const intro = $('intro') as HTMLDialogElement;
  intro.addEventListener('keydown', (ev) => ev.stopPropagation());
  $('introgo').onclick = () => {
    intro.close();
    wardrobe('¡A jugar!');
  };
  intro.addEventListener('close', () => {
    prefs.welcomed = true;
    save();
  });
  $('introbtn').onclick = () => {
    ($('menu') as HTMLDialogElement).close();
    intro.showModal();
  };
  if (!prefs.welcomed) intro.showModal();
  // En el vestuario se desplaza el encuadre para que el panel no tape al personaje.
  let shifted = false;
  function frame() {
    if (walker.editing) {
      const tall = innerWidth < innerHeight;
      cam.setViewOffset(innerWidth, innerHeight, tall ? 0 : 180, tall ? innerHeight * 0.27 : 0, innerWidth, innerHeight);
      shifted = true;
    } else if (shifted) {
      cam.clearViewOffset();
      shifted = false;
    }
  }
  $('view3').onclick = (ev) => { (ev.currentTarget as HTMLElement).blur(); prefs.third = !prefs.third; save(); };

  $('aerial').onclick = () => (walker.aerial = !walker.aerial);
  $('time').onclick = () => {
    mode = prefs.hour = (mode + 1) % MODES.length;
    save();
    $('time').textContent = MODES[mode];
    light();
  };
  $('help').textContent = touch
    ? 'Izquierda: caminar. Derecha: mirar.'
    : 'Clic para mirar, WASD caminar, Mayús correr, Espacio saltar, E vehículo, F ficha de un negocio, T 3ª persona, V aérea, M mapa, B calles, P foto, Esc menú.';
  const pad = setupGamepad(walker, { notify: ui.toast, sound: () => sound.apply(), map: ui.map, near: negocios.abrirCerca });
  $('demo').hidden = !town.demo;
  $('jump').hidden = !touch;
  $('loading').remove();

  // Contador de fps: con ?fps en la dirección o desde el menú.
  let frames = 0, worst = 0, since = performance.now();

  let last = performance.now(), hud = 0, shadowPose = '', lastFlash = 0;
  renderer.setAnimationLoop((now) => {
    if (stats) {
      frames++;
      worst = Math.max(worst, now - last);
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    pad(dt, now);
    walker.update(dt);
    const flash = heavens.update(now / 1000, dt, renderer.getPixelRatio());
    if (flash !== lastFlash) {
      // El relámpago ilumina un instante todo el pueblo.
      hemi.intensity += (flash - lastFlash) * 3;
      if (flash > lastFlash + 0.2) sound.thunder(); // solo al empezar el relámpago
      lastFlash = flash;
    }
    real.update(now / 1000, canvas.height);
    sound.update(night, weather.now.rain);
    life.update(dt, walker.e, walker.n, night, weather.now.rain, weather.now.wind, canvas.height);
    frame();
    body.update(walker, dt);
    vehicles.update(walker);
    garage();
    negocios.update();
    if (touch) $('jump').hidden = !!walker.ride;
    // La niebla, la lluvia y la nieve acortan la vista (desde el aire, menos).
    const clear = walker.aerial ? 1600 : 900;
    const far = Math.round(clear - fade * (clear - (walker.aerial ? 450 : 80)));
    if (fog.far !== far) {
      fog.near = Math.min(150, far * 0.1);
      fog.far = far;
      cam.far = far + 100; // lo que tapa la niebla no se dibuja
      cam.updateProjectionMatrix();
    }
    key.target.position.copy(cam.position);
    key.position.copy(cam.position).addScaledVector(dir, 250);
    if (now > hud) {
      hud = now + 400;
      $('street').textContent = town.street(walker.e, walker.n);
    }
    ui.update();
    detail(walker.e, walker.n, walker.aerial);
    const speaker = prefs.sound ? '🔊' : '🔇';
    if ($('mutebtn').textContent !== speaker) {
      $('mutebtn').textContent = speaker;
      $('mutebtn').setAttribute('aria-label', prefs.sound ? 'Silenciar' : 'Activar el sonido');
    }
    $('cross').hidden = !prefs.cross || prefs.third || !!walker.ride || walker.aerial || walker.editing;
    const label = prefs.third ? '1ª persona' : '3ª persona';
    if ($('view3').textContent !== label) $('view3').textContent = label;
    const sky = walker.aerial ? 'Volver a pie' : 'Vista aérea';
    if ($('aerial').textContent !== sky) $('aerial').textContent = sky;
    // Las sombras solo cambian si el paseante se mueve, gira o su cuerpo aún está en movimiento.
    const pose = `${prefs.third} ${walker.editing} ${walker.e.toFixed(2)} ${walker.n.toFixed(2)} ${walker.feet.toFixed(2)} ${walker.yaw.toFixed(3)} ${walker.aerial} ${walker.ride} ${walker.steer.toFixed(2)}`;
    if (pose !== shadowPose || walker.gait > 0.01) {
      shadowPose = pose;
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, cam);
    if (stats && now - since >= 1000) {
      const { calls, triangles } = renderer.info.render;
      stats.textContent = `${Math.round((frames * 1000) / (now - since))} fps · peor ${Math.round(worst)} ms · ` +
        `${calls} llamadas · ${Math.round(triangles / 1000)} mil triángulos`;
      frames = 0; worst = 0; since = now;
    }
  });
  if (import.meta.env.DEV) {
    Object.assign(window, { walker, renderer, town, sound, life, scene, cam, fx, light, prefs });
    import('./notes').then((m) => m.setupNotes({ town, walker, renderer, scene, cam }));
  }
}
