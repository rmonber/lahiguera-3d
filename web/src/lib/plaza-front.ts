/** Frente de la Plaza del 1 de Mayo a la calle Ramón y Cajal: pilares, reja, paneles con el escudo, arcos y barandillas.
 *  Medido en la ortofoto: la línea del muro y dónde van los nueve pilares centrales. A partir de Street View (solo como
 *  referencia, sin copiar imágenes): el aspecto, cuáles son los huecos y las alturas, que son a ojo. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { merge, type V } from './geo';
import { along, brickBox, brickMap, LENGTH, OPENINGS, PILLARS, U, type P } from './plaza-floor';
import type { Town } from './town';
import { pulir } from './realismo';

// Escudo municipal (BOJA 20-12-2004), de Wikimedia Commons: ver el crédito en README.md.
const ARMS = '/escudo.png', ARMS_RATIO = 0.57; // ancho entre alto
const LAMPS = [PILLARS[4], PILLARS[7]]; // pilares con farol

export function buildFront(t: Town, at: (p: P) => P, level: number) {
  const group = new THREE.Group(), heads: P[] = [];
  const g = merge(), bulbs = merge(), bricks: THREE.BufferGeometry[] = [], panels: THREE.BufferGeometry[] = [], arms: THREE.BufferGeometry[] = [];
  const turn = Math.atan2(U[1], U[0]), iron = '#2c3238', arch = '#5d676d', railing = '#1f3a2e';
  const pos = (s: number, d: number, y: number): V => { const [e, n] = at(along(s, d)); return [e, y, -n]; };
  const MEDIO = PILLARS.length - 2; // este pilar nace encima del muro: por debajo pasa el panel grande
  const street = (s: number) => t.ground(...at(along(s, 0)));
  const brick = (long: number, high: number, deep: number, s: number, d: number, y: number) =>
    bricks.push(brickBox(long, high, deep, turn, pos(s, d, y)));
  /** Coronación de un pilar: sobre la calle, y siempre por encima de la plaza. */
  const crest = (s: number) => Math.max(street(s) + 2.55, level + 1.6) - 2.55;
  const solid = (s: number, d: number, long: number, deep: number) =>
    t.addSolid(new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) =>
      at(along(s + (u * long) / 2, d + (v * deep) / 2)))));

  PILLARS.forEach((s, i) => {
    const y = crest(s), foot = i === MEDIO ? level + 0.3 : Math.min(y, street(s)) - 0.3;
    brick(0.55, y + 2.25 - foot, 0.55, s, 0, (y + 2.25 + foot) / 2);
    brick(0.68, 0.1, 0.68, s, 0, y + 2.3);
    brick(0.46, 0.1, 0.46, s, 0, y + 2.4);
    brick(0.24, 0.12, 0.24, s, 0, y + 2.51);
    solid(s, 0, 0.55, 0.55);
    if (!LAMPS.includes(s)) return;
    g.rod(iron, pos(s, 0, y + 2.55), pos(s, 0, y + 3.15), 0.035, 6);
    bulbs.box('#fff', [0.24, 0.36, 0.24], pos(s, 0, y + 3.35), [0, turn, 0]);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      g.rod(iron, pos(s + u * 0.11, v * 0.11, y + 3.16), pos(s + u * 0.15, v * 0.15, y + 3.55), 0.014, 4);
    g.box(iron, [0.4, 0.06, 0.4], pos(s, 0, y + 3.57), [0, turn, 0]);
    g.rod(iron, pos(s, 0, y + 3.6), pos(s, 0, y + 3.78), 0.05, 6);
    heads.push(at(along(s, 0)));
  });

  for (let i = 0; i + 1 < PILLARS.length; i++) {
    const s0 = PILLARS[i], s1 = PILLARS[i + 1], mid = (s0 + s1) / 2, gap = s1 - s0 - 0.55, y = street(mid);
    const top = level;
    if (OPENINGS.includes(i)) {
      drawArch(mid, (s1 - s0) / 2, Math.max(crest(s0), crest(s1)) + 2.55);
      // Barandilla de la acera, delante de la escalinata: barrotes, aspa y aro.
      const h = gap / 2 - 0.1, d = -1.5, low = t.ground(...at(along(mid, d)));
      for (const k of [-1, -0.7, -0.4, 0.4, 0.7, 1]) g.rod(railing, pos(mid + k * h, d, low), pos(mid + k * h, d, low + 1), Math.abs(k) === 1 ? 0.035 : 0.016, 5);
      for (const up of [0.12, 1]) g.rod(railing, pos(mid - h, d, low + up), pos(mid + h, d, low + up), 0.028, 5);
      for (const k of [-1, 1]) g.rod(railing, pos(mid - h * 0.7, d, low + 0.56 - k * 0.44), pos(mid + h * 0.7, d, low + 0.56 + k * 0.44), 0.018, 4);
      g.add(new THREE.TorusGeometry(0.17, 0.018, 4, 16), railing, pos(mid, d, low + 0.56), [0, turn, 0]);
      solid(mid, d, 2 * h + 0.1, 0.12);
      continue;
    }
    // Muro bajo con la plaza rellena detrás, y reja encima.
    const wall = top + 0.35;
    brick(gap, wall - y + 0.3, 0.32, mid, 0, (wall + y - 0.3) / 2);
    brick(gap, 0.09, 0.4, mid, 0, wall + 0.04);
    if (gap > 1.3 && s0 >= 0 && s1 <= LENGTH) {
      panels.push(new THREE.PlaneGeometry(gap - 0.15, 0.7).rotateY(turn).translate(...pos(mid, -0.17, y + 0.64)));
      arms.push(new THREE.PlaneGeometry(0.64 * ARMS_RATIO, 0.64).rotateY(turn).translate(...pos(mid, -0.175, y + 0.64)));
    }
    const bars = Math.round(gap / 0.14), iy = wall + 0.08;
    for (let k = 1; k < bars; k++) {
      const s = s0 + 0.28 + (gap * k) / bars, high = k % 2 ? 0.82 : 0.94;
      g.rod(iron, pos(s, 0, iy), pos(s, 0, iy + high), 0.011, 4);
      g.add(new THREE.ConeGeometry(0.028, 0.11, 4), iron, pos(s, 0, iy + high + 0.05));
    }
    for (const up of [0.1, 0.68]) g.rod(iron, pos(s0 + 0.28, 0, iy + up), pos(s1 - 0.28, 0, iy + up), 0.02, 4);
    solid(mid, 0, s1 - s0, 0.32);
  }

  // Panel grande junto a La Cueva: escudo, texto y la foto de una procesión, que aquí es solo un dibujo de manchas.
  const [p0, p1] = [LENGTH + 0.32, PILLARS[MEDIO + 1] - 0.3], pm = (p0 + p1) / 2, py = Math.max(street(pm) + 0.86, level - 0.62);
  brick(p1 - p0, level - street(pm) + 0.6, 0.02, pm, -0.165, (level + street(pm)) / 2);
  const grande = new THREE.PlaneGeometry(p1 - p0 - 0.05, 0.95).rotateY(turn).translate(...pos(pm, -0.19, py));
  arms.push(new THREE.PlaneGeometry(0.5 * ARMS_RATIO, 0.5).rotateY(turn).translate(...pos(p0 + 0.3, -0.195, py + 0.1)));

  /** Arco de forja: dos medios aros con rizos entre ellos, puntas por fuera y remate en lo alto. */
  function drawArch(mid: number, R: number, y: number) {
    const p = (a: number, r: number) => pos(mid - Math.cos(a) * r, 0, y + Math.sin(a) * r);
    const N = 20;
    for (let k = 0; k < N; k++) {
      const a = (k * Math.PI) / N, b = ((k + 1) * Math.PI) / N, c = (a + b) / 2;
      g.rod(arch, p(a, R), p(b, R), 0.025, 5);
      g.rod(arch, p(a, R - 0.26), p(b, R - 0.26), 0.018, 4);
      g.add(new THREE.TorusGeometry(0.085, 0.011, 3, 10), arch, p(c, R - 0.13), [0, turn, 0]);
      g.rod(arch, p(c, R), p(c, R + 0.16), 0.011, 4);
    }
    g.rod(arch, p(Math.PI / 2, R), p(Math.PI / 2, R + 0.55), 0.022, 5);
    g.add(new THREE.ConeGeometry(0.06, 0.2, 5), arch, p(Math.PI / 2, R + 0.6));
    g.rod(arch, pos(mid - 0.18, 0, y + R + 0.32), pos(mid + 0.18, 0, y + R + 0.32), 0.015, 4);
  }

  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = shadow;
    o.receiveShadow = true;
    group.add(o);
  };
  mesh(mergeGeometries(bricks)!, new THREE.MeshLambertMaterial({ map: brickMap() }));
  mesh(mergeGeometries(panels)!, pulir(new THREE.MeshLambertMaterial({ map: panelMap() }), 'azulejo'), false);
  mesh(grande, pulir(new THREE.MeshLambertMaterial({ map: procesion() }), 'azulejo'), false);
  mesh(g.done(), pulir(new THREE.MeshLambertMaterial({ vertexColors: true }), 'oscuro'));
  const shield = new THREE.TextureLoader().load(ARMS);
  shield.colorSpace = THREE.SRGBColorSpace;
  shield.anisotropy = 8;
  mesh(mergeGeometries(arms)!, pulir(new THREE.MeshLambertMaterial({ map: shield, transparent: true, alphaTest: 0.5 }), 'azulejo'), false);
  const glass = new THREE.MeshLambertMaterial({ color: '#d9d4c6', emissive: '#ffc778', emissiveIntensity: 0 });
  mesh(bulbs.done(), glass, false);
  return { group, heads, night: (k: number) => { glass.emissiveIntensity = k * 1.8; } };
}

function canvas(w: number, h: number) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return { cv, c: cv.getContext('2d')! };
}
function texture(cv: HTMLCanvasElement) {
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function procesion() {
  const { cv, c } = canvas(1024, 256), azar = (i: number) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
  c.fillStyle = '#f1efea'; c.fillRect(0, 0, 1024, 256);
  c.fillStyle = '#b5b0a6'; for (let j = 0; j < 12; j++) c.fillRect(180 + ((j * 13) % 18), 40 + j * 15, 130 - ((j * 29) % 50), 3);
  c.save(); c.beginPath(); c.rect(372, 8, 372, 240); c.clip();
  c.fillStyle = '#e4e0da'; c.fillRect(372, 8, 372, 240);
  c.fillStyle = '#8fb0cc'; c.fillRect(470, 8, 90, 50);
  c.fillStyle = '#8a5d47'; for (const x of [392, 432, 640, 690]) c.fillRect(x, 24, 16, 34);
  for (let i = 0; i < 420; i++) { c.fillStyle = ['#a33a3c', '#7d2a2f', '#e6ded3', '#3a3134', '#c08a72', '#b84a48'][Math.floor(azar(i) * 6)]; c.beginPath(); c.arc(372 + azar(i + 500) * 372, 96 + azar(i + 900) * 150, 4 + azar(i + 1300) * 6, 0, 7); c.fill(); }
  c.fillStyle = '#26222b'; c.beginPath(); c.moveTo(560, 52); c.lineTo(622, 226); c.lineTo(498, 226); c.fill();
  c.fillStyle = '#d9b45e'; c.beginPath(); c.arc(560, 56, 15, 0, 7); c.fill(); c.fillStyle = '#ecd2bb'; c.beginPath(); c.arc(560, 62, 8, 0, 7); c.fill();
  c.fillStyle = '#b8923f'; c.fillRect(492, 214, 136, 12); c.restore();
  c.fillStyle = '#b3bd8c'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(960 + azar(i) * 46, 130 + azar(i + 70) * 110, 7, 3, azar(i + 30) * 3, 0, 7); c.fill(); }
  return texture(cv);
}

/** Paño de azulejo blanco con renglones de texto ilegibles a los lados; el escudo va aparte, en el centro. */
function panelMap() {
  const { cv, c } = canvas(512, 160);
  c.fillStyle = '#eeebe2';
  c.fillRect(0, 0, 512, 160);
  c.strokeStyle = '#8d8a80';
  c.lineWidth = 6;
  c.strokeRect(3, 3, 506, 154);
  c.fillStyle = '#8a8880';
  for (const x of [34, 318])
    for (let j = 0; j < 9; j++) c.fillRect(x + ((j * 13) % 20), 26 + j * 13, 150 - ((j * 29) % 40), 3);
  return texture(cv);
}
