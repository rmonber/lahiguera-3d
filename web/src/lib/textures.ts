/** Texturas generadas al arrancar (no se descarga nada): cal, piedra, teja y chapa; asfalto, baldosa, tierra y hormigón.
 *  Cada canal es un material y solo aclara u oscurece el color que ya hubiera (media = sin cambio), así que de
 *  lejos se funden solas. Son ambiente, no dato: no salen de fotos de las casas. */
import * as THREE from 'three';

export const TEX = 4; // metros que cubre una repetición
/** Materiales de paredes y tejados: canal de `skins()` que usa cada vértice. */
export type Skin = 'cal' | 'piedra' | 'teja' | 'chapa' | 'liso';
export const MASK: Record<Skin, number[]> = {
  cal: [1, 0, 0, 0], piedra: [0, 1, 0, 0], teja: [0, 0, 1, 0], chapa: [0, 0, 0, 1], liso: [0, 0, 0, 0],
};

const SIZE = 512;
const hash = (x: number, y: number, k: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Ruido suave que casa por los bordes: `n` celdas por repetición. x, y en [0, 1). */
function noise(x: number, y: number, n: number, k: number, ny = n) {
  const i = Math.floor(x * n), j = Math.floor(y * ny);
  let u = x * n - i, v = y * ny - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const i1 = (i + 1) % n, j1 = (j + 1) % ny;
  return (hash(i, j, k) * (1 - u) + hash(i1, j, k) * u) * (1 - v) + (hash(i, j1, k) * (1 - u) + hash(i1, j1, k) * u) * v;
}
const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Paint = (x: number, y: number) => number; // claridad, en torno a 0

const cal: Paint = (x, y) =>
  (noise(x, y, 5, 1) - 0.5) * 0.06 + (noise(x, y, 17, 2) - 0.5) * 0.07 // capas de cal
  + (noise(x, y, 28, 3, 70) - 0.5) * 0.06 // brochazos tendidos
  + (noise(x, y, 128, 4) - 0.5) * 0.05;

/** Mampostería: hiladas de alto desigual y piedras de largo desigual, con la junta más clara. */
const COURSES = [0, 0.085, 0.155, 0.245, 0.325, 0.4, 0.495, 0.57, 0.655, 0.74, 0.815, 0.91, 1];
const piedra: Paint = (x, y) => {
  const wx = x + (noise(x, y, 24, 5) - 0.5) * 0.012, wy = (y + (noise(x, y, 24, 6) - 0.5) * 0.012 + 1) % 1;
  let r = 0;
  while (wy >= COURSES[r + 1]) r++;
  const cols = 8 + Math.floor(hash(r, 0, 7) * 4);
  const edge = (i: number) => (i + (hash(((i % cols) + cols) % cols, r, 8) - 0.5) * 0.5) / cols;
  const px = wx + 1 - hash(r, 1, 9) ;
  let i = Math.floor(px * cols);
  if (px < edge(i)) i--; else if (px >= edge(i + 1)) i++;
  const d = Math.min(px - edge(i), edge(i + 1) - px, wy - COURSES[r], COURSES[r + 1] - wy) * TEX; // m hasta la junta
  const stone = (hash(((i % cols) + cols) % cols, r, 10) - 0.5) * 0.3 + (noise(x, y, 60, 11) - 0.5) * 0.16;
  const k = step(0.006, 0.024, d);
  return stone * k + 0.16 * (1 - k) - 0.14 * step(0.05, 0.02, d) * k;
};

/** Teja árabe: canales y cobijas que bajan por el faldón, con el solape de cada fila. */
const teja: Paint = (x, y) => {
  const cols = 20, rows = 10, i = Math.floor(x * cols), u = x * cols - i;
  const j = Math.floor(y * rows), v = y * rows - j;
  const round = Math.sin(u * Math.PI); // lomo de la teja
  return 0.55 * round + (hash(i, j, 12) - 0.5) * 0.15 + (noise(x, y, 9, 13) - 0.5) * 0.14
    - 0.16 * step(0.14, 0.0, v) * round + (noise(x, y, 100, 14) - 0.5) * 0.08;
};

/** Chapa grecada: nervios cada 25 cm y una junta cada 2 m. */
const chapa: Paint = (x, y) => {
  const u = (x * 16) % 1, v = (y * 2) % 1;
  return 0.12 * step(0.1, 0.2, u) * step(0.42, 0.32, u) - 0.22 * step(0.3, 0.42, u) * step(0.54, 0.46, u)
    - 0.12 * step(0.01, 0.004, v) + (noise(x, y, 6, 15, 3) - 0.5) * 0.1;
};

const asfalto: Paint = (x, y) =>
  (noise(x, y, 256, 21) - 0.5) * 0.42 + (noise(x, y, 6, 23) - 0.5) * 0.06;
/** Baldosa de acera de 40 cm con cuatro pastillas. */
const baldosa: Paint = (x, y) => {
  const u = (x * 10) % 1, v = (y * 10) % 1, a = (u * 2) % 1, b = (v * 2) % 1;
  const joint = step(0.045, 0.02, Math.min(u, 1 - u, v, 1 - v)), groove = step(0.08, 0.03, Math.min(a, 1 - a, b, 1 - b));
  return (hash(Math.floor(x * 10), Math.floor(y * 10), 24) - 0.5) * 0.12 + (noise(x, y, 120, 25) - 0.5) * 0.1 - 0.28 * joint - 0.1 * groove;
};
const tierra: Paint = (x, y) => {
  const pebble = step(0.72, 0.86, noise(x, y, 70, 26));
  return (noise(x, y, 8, 27) - 0.5) * 0.18 + (noise(x, y, 40, 28) - 0.5) * 0.16 + (noise(x, y, 160, 29) - 0.5) * 0.16 + pebble * 0.18;
};
const hormigon: Paint = (x, y) =>
  (noise(x, y, 5, 30) - 0.5) * 0.12 + (noise(x, y, 30, 31) - 0.5) * 0.08 + (noise(x, y, 180, 32) - 0.5) * 0.12;

function bake(paints: Paint[]) {
  const data = new Uint8Array(SIZE * SIZE * 4), one = new Float32Array(SIZE * SIZE);
  paints.forEach((paint, ch) => {
    let sum = 0;
    for (let j = 0, k = 0; j < SIZE; j++)
      for (let i = 0; i < SIZE; i++, k++) sum += one[k] = paint((i + 0.5) / SIZE, (j + 0.5) / SIZE);
    const mean = sum / one.length; // centrada: de lejos no cambia el color
    for (let k = 0; k < one.length; k++) data[k * 4 + ch] = Math.min(255, Math.max(0, 128 + (one[k] - mean) * 255));
  });
  const t = new THREE.DataTexture(data, SIZE, SIZE);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

let walls: THREE.Texture | undefined, floor: THREE.Texture | undefined;

/** Material cuya geometría trae `tuv` (posición en repeticiones) y `skin` (canal: ver MASK). */
export function skinned<M extends THREE.Material>(m: M, ground = false): M {
  if (ground) m.userData.luz = 'suelo';
  const map = ground ? (floor ??= bake([asfalto, baldosa, tierra, hormigon])) : (walls ??= bake([cal, piedra, teja, chapa]));
  m.onBeforeCompile = (s) => {
    s.uniforms.skins = { value: map };
    s.vertexShader = 'attribute vec2 tuv; attribute vec4 skin; varying vec2 vTuv; varying vec4 vSkin;\n'
      + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTuv = tuv; vSkin = skin;');
    s.fragmentShader = 'uniform sampler2D skins; varying vec2 vTuv; varying vec4 vSkin;\n'
      + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec4 grano = texture2D(skins, vTuv) * 2.0 - 1.0;
        diffuseColor.rgb *= 1.0 + dot(vSkin, grano);
        float relieve = dot(vSkin * ${ground ? 'vec4(0.006, 0.012, 0.009, 0.006)' : 'vec4(0.02, 0.05, 0.06, 0.05)'}, grano);`);
  };
  m.customProgramCacheKey = () => `skinned${ground}`; // cada uno con su relieve
  return m;
}

/** Grano del suelo. El material se deduce del color pintado: gris = asfalto, beis = hormigón, ocre y verde = tierra. */
export function grounded<M extends THREE.Material>(m: M): M {
  m.userData.luz = 'suelo';
  const map = (floor ??= bake([asfalto, baldosa, tierra, hormigon]));
  m.onBeforeCompile = (s) => {
    s.uniforms.skins = { value: map };
    s.vertexShader = 'varying vec2 vGround;\n'
      + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vGround = position.xz / ${TEX.toFixed(1)};`);
    s.fragmentShader = 'uniform sampler2D skins; varying vec2 vGround;\n'
      + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec3 gc = diffuseColor.rgb;
        float gt = max(gc.r, gc.g), gs = (gt - gc.b) / max(gt, 0.001);
        float earth = smoothstep(0.42, 0.58, gs), road = 1.0 - smoothstep(0.17, 0.21, gs);
        vec4 near = texture2D(skins, vGround) * 2.0 - 1.0;
        vec4 wide = texture2D(skins, vGround * 0.093) * 2.0 - 1.0; // manchas grandes: disimulan la repetición
        vec4 kind = vec4(road, 0.0, earth, (1.0 - earth) * (1.0 - road));
        diffuseColor.rgb *= 1.0 + dot(near + wide * vec4(0.25, 0.0, 0.6, 0.5), kind);
        float relieve = dot(near * vec4(0.006, 0.0, 0.009, 0.008), kind);`);
  };
  m.customProgramCacheKey = () => 'grounded';
  return m;
}
