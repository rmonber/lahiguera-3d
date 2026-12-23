import * as THREE from 'three';
import { buildAmbient } from './ambient';
import { buildBody } from './body';
import { buildTerrain, buildTown, buildTrees } from './build';
import { Walker } from './controls';
import { sun } from './sun';
import { Town } from './town';
import { setupUI } from './ui';

const $ = (id: string) => document.getElementById(id)!;
const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export async function start() {
  const canvas = $('view') as HTMLCanvasElement;
  const touch = matchMedia('(pointer: coarse)').matches;
  const town = await Town.load('/data/town.bin');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  renderer.shadowMap.enabled = !touch;
  renderer.shadowMap.autoUpdate = false; // se recalculan solo cuando algo cambia
  const scene = new THREE.Scene();
  const fog = (scene.fog = new THREE.Fog('#fff', 150, 900));
  const cam = new THREE.PerspectiveCamera(70, 1, 0.1, 2500);

  const { group, litMat } = buildTown(town);
  scene.add(group, buildTerrain(town, touch ? 2048 : 4096), buildTrees(town));

  const ambient = buildAmbient(town, touch);
  scene.add(ambient.group);

  const hemi = new THREE.HemisphereLight();
  const key = new THREE.DirectionalLight();
  key.castShadow = !touch;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 500 });
  key.shadow.normalBias = 0.15;
  scene.add(hemi, key, key.target);

  const walker = new Walker(cam, town, canvas);
  const body = buildBody();
  scene.add(body.group);
  const dir = new THREE.Vector3();
  const ui = setupUI(town, walker, touch);
  let real = true;

  function light() {
    const d = new Date();
    if (!real) d.setUTCHours(11, 0, 0, 0);
    const { alt, az } = sun(d);
    const day = clamp((alt + 0.1) / 0.3); // 0 noche, 1 día
    const warm = day * (1 - clamp(alt / 0.5));
    const sky = mix('#0b1424', '#8fbbe0', day).lerp(new THREE.Color('#e8a878'), warm * 0.45);
    scene.background = sky;
    fog.color.copy(sky);
    hemi.color.copy(mix('#5c7299', '#dcebff', day));
    hemi.groundColor.copy(mix('#1a1d28', '#a08c68', day));
    hemi.intensity = 0.55 + day * 1.15;
    // De noche la luz principal hace de luna, desde un punto fijo.
    const a = alt > -0.05 ? Math.max(alt, 0.06) : 0.9, z = alt > -0.05 ? az : 2.4;
    dir.set(Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a));
    key.color.copy(mix('#8fa8d8', '#fff3df', day).lerp(new THREE.Color('#ff9d5c'), warm * 0.6));
    key.intensity = 0.35 + day * 2.2;
    litMat.emissiveIntensity = (1 - day) * 1.4;
    ambient.night(1 - day);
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
  resize();

  $('aerial').onclick = () => (walker.aerial = !walker.aerial);
  $('time').onclick = () => {
    real = !real;
    $('time').textContent = real ? 'Hora real' : 'Mediodía';
    light();
  };
  $('help').textContent = touch
    ? 'Izquierda: caminar. Derecha: mirar.'
    : 'Clic para mirar, WASD caminar, Mayús correr, Espacio saltar, V vista aérea, M mapa, B buscar calle.';
  $('demo').hidden = !town.demo;
  $('jump').hidden = !touch;
  $('loading').remove();

  // Contador para pruebas de rendimiento: solo con ?fps en la dirección.
  const stats = new URLSearchParams(location.search).has('fps') ? $('stats') : null;
  if (stats) stats.hidden = false;
  let frames = 0, worst = 0, since = performance.now();

  let last = performance.now(), hud = 0, shadowPose = '';
  renderer.setAnimationLoop((now) => {
    if (stats) {
      frames++;
      worst = Math.max(worst, now - last);
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    walker.update(dt);
    body.update(walker, dt);
    const far = walker.aerial ? 1600 : 900;
    if (fog.far !== far) {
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
    // Las sombras solo cambian si el paseante se mueve, gira o su cuerpo aún está en movimiento.
    const pose = `${walker.e.toFixed(2)} ${walker.n.toFixed(2)} ${walker.feet.toFixed(2)} ${walker.yaw.toFixed(3)} ${walker.aerial}`;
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
    Object.assign(window, { walker, renderer, town });
    import('./notes').then((m) => m.setupNotes({ town, walker, renderer, scene, cam }));
  }
}
