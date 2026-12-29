/** Luz de las farolas sin focos: un mapa visto desde arriba con lo que alumbra cada una (las casas la tapan),
 *  que se suma en el sombreado de todo lo que haya en la calle. De día no cuesta nada. */
import * as THREE from 'three';
import type { Luz } from './fachada';
import type { Town } from './town';

const SIZE = 2048, REACH = 20, RAYS = 72, CELL = 20, HEAD = 3.3, ALCANCE = 12; // m; ALCANCE, el de un cartel

/** `spots`: [este, norte] de cada bombilla. `luces`: los carteles encendidos, cada uno con su color. */
export function lampLight(t: Town, spots: [number, number][], luces: Luz[]) {
  const walls = muros(t), rotulos = carteles(t, walls, luces);
  const uniforms = {
    lampMap: { value: draw(t, walls, spots) },
    lampGround: { value: ground(t) },
    signMap: { value: rotulos.map },
    signBox: { value: rotulos.box }, // oeste, norte (z) y lado
    lampNight: { value: 0 },
  };
  const fine = t.fine, size = (2 * t.half).toFixed(1), step = (fine ? t.step / fine.k : t.step).toFixed(3), n = (fine?.n ?? t.n).toFixed(1);

  function patch(m: THREE.Material) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r);
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = 'uniform sampler2D lampGround; varying vec4 vLamp;\n'
        + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
          vec4 lw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            lw = instanceMatrix * lw;
          #endif
          lw = modelMatrix * lw;
          vec3 ln = normalize(inverseTransformDirection(transformedNormal, viewMatrix));
          float lg = texture2D(lampGround, (vec2(lw.x + ${size} * 0.5, ${size} * 0.5 - lw.z) / ${step} + 0.5) / ${n}).r;
          vLamp = vec4(lw.xz + ln.xz * 0.6, lw.y - lg, ln.y); // un poco por delante de la pared, no dentro`);
      s.fragmentShader = `#define LAMP_SIZE ${size}\n` + 'uniform sampler2D lampMap, signMap; uniform vec3 signBox; uniform float lampNight; varying vec4 vLamp;\n'
        + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (lampNight > 0.0) {
            float ll = texture2D(lampMap, vLamp.xy / ${size} + 0.5).r;
            ll *= 1.0 - smoothstep(2.4, 7.5, vLamp.z); // por encima de la bombilla se apaga
            ll *= 1.0 - smoothstep(${(HEAD - 0.6).toFixed(1)}, ${HEAD.toFixed(1)}, vLamp.z) * clamp(vLamp.w * 2.0, 0.0, 1.0); // tejados, no
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.6, 0.27) * (ll * lampNight * 1.5);
            #ifndef USE_EMISSIVEMAP // el propio rótulo no: se le borrarían las letras
            vec2 su = (vLamp.xy - signBox.xy) / signBox.z;
            if (su.x > 0.0 && su.y > 0.0 && su.x < 1.0 && su.y < 1.0) // carteles: tiñen también lo que no es de su color
              totalEmissiveRadiance += (diffuseColor.rgb * 0.9 + 0.04) * texture2D(signMap, su).rgb
                * ((1.0 - smoothstep(3.2, 7.5, vLamp.z)) * (1.0 - smoothstep(3.4, 4.2, vLamp.z) * clamp(vLamp.w * 2.0, 0.0, 1.0)) * lampNight * 0.75);
            #endif
          }`);
    };
    m.customProgramCacheKey = () => `${key}|farolas`;
    m.needsUpdate = true;
  }

  return {
    /** Prepara todos los materiales con luz que haya en la escena. */
    apply(scene: THREE.Object3D) {
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        for (const m of [(o as THREE.Mesh).material ?? []].flat())
          if (m instanceof THREE.MeshLambertMaterial && !seen.has(m)) { seen.add(m); patch(m); }
      });
    },
    night(v: number) { uniforms.lampNight.value = v > 0.02 ? v : 0; },
  };
}

/** Altura del terreno, para saber a qué altura del suelo está cada punto. */
function ground(t: Town) {
  const { h, n } = t.fine ?? { h: t.heights, n: t.n };
  const tex = new THREE.DataTexture(Uint16Array.from(h, (v) => THREE.DataUtils.toHalfFloat(v)), n, n, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

type Muros = Map<string, number[][]>;
function muros(t: Town): Muros {
  const walls: Muros = new Map();
  for (const b of t.buildings)
    for (const r of b.rings)
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        const w = [r[j], r[j + 1], r[i], r[i + 1]];
        for (let e = Math.floor(Math.min(w[0], w[2]) / CELL); e <= Math.floor(Math.max(w[0], w[2]) / CELL); e++)
          for (let n = Math.floor(Math.min(w[1], w[3]) / CELL); n <= Math.floor(Math.max(w[1], w[3]) / CELL); n++) {
            const k = `${e},${n}`;
            (walls.get(k) ?? walls.set(k, []).get(k)!).push(w);
          }
      }
  return walls;
}

/** Pinta lo que alumbra una luz en (e0, n0) hasta `reach` metros, tapada por las casas. `en` pasa de metros a píxeles, a `s` por metro. */
function alumbra(c: CanvasRenderingContext2D, walls: Muros, e0: number, n0: number, reach: number, s: number, en: (e: number, n: number) => [number, number], color: (f: number) => string) {
  const near = new Set<number[]>();
  for (let x = Math.floor((e0 - reach) / CELL); x <= Math.floor((e0 + reach) / CELL); x++)
    for (let y = Math.floor((n0 - reach) / CELL); y <= Math.floor((n0 + reach) / CELL); y++)
      for (const w of walls.get(`${x},${y}`) ?? []) near.add(w);
  // Tres veces desde puntos algo separados: así las sombras tienen el borde suave.
  for (const [je, jn] of [[0.35, 0], [-0.18, 0.3], [-0.18, -0.3]]) {
    const e = e0 + je, n = n0 + jn, [x0, y0] = en(e, n);
    c.beginPath();
    for (let i = 0; i < RAYS; i++) {
      const a = (i / RAYS) * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
      let d = reach;
      for (const [ax, ay, bx, by] of near) {
        const ex = bx - ax, ey = by - ay, det = ex * dy - ey * dx;
        if (Math.abs(det) < 1e-9) continue;
        const k = (ex * (ay - n) - ey * (ax - e)) / det, u = (dx * (ay - n) - dy * (ax - e)) / det;
        if (k > 0 && k < d && u >= 0 && u <= 1) d = k;
      }
      d = Math.min(d + 0.5, reach); // que alcance la propia pared
      c.lineTo(x0 + dx * d * s, y0 - dy * d * s);
    }
    const g = c.createRadialGradient(x0, y0, 0, x0, y0, reach * s);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, color(i / 10));
    c.fillStyle = g;
    c.fill();
  }
}

/** Mapa en color de los carteles. Solo cubre el trozo de pueblo donde los hay: así es pequeño y nítido. */
function carteles(t: Town, walls: Muros, luces: Luz[]) {
  const es = luces.map((l) => l.e), ns = luces.map((l) => l.n), w = Math.min(...es) - ALCANCE, top = Math.max(...ns) + ALCANCE;
  const lado = luces.length ? Math.max(Math.max(...es) + ALCANCE - w, top - Math.min(...ns) + ALCANCE) : 1;
  const cv = document.createElement('canvas');
  cv.width = cv.height = luces.length ? Math.min(2048, Math.ceil(lado * 4)) : 1;
  const c = cv.getContext('2d', { willReadFrequently: true })!, s = cv.width / lado;
  c.globalCompositeOperation = 'lighter';
  for (const l of luces) {
    const { r, g, b } = new THREE.Color(l.color);
    alumbra(c, walls, l.e, l.n, ALCANCE, s, (e, n) => [(e - w) * s, (top - n) * s], (f) => {
      const v = ((1 - f * f) ** 2 / (1 + ((f * ALCANCE) / 3.6) ** 2)) * 85 * l.k;
      return `rgb(${[r, g, b].map((q) => Math.round(q * v)).join(',')})`;
    });
  }
  const tex = new THREE.DataTexture(new Uint8Array(c.getImageData(0, 0, cv.width, cv.height).data), cv.width, cv.width); // primera fila = norte
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { map: tex, box: new THREE.Vector3(luces.length ? w : 1e6, -top, lado) };
}

function draw(t: Town, walls: Muros, spots: [number, number][]) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const c = cv.getContext('2d', { willReadFrequently: true })!, s = SIZE / (2 * t.half);
  c.globalCompositeOperation = 'lighter';
  for (const [e0, n0] of spots)
    alumbra(c, walls, e0, n0, REACH, s, (e, n) => [(e + t.half) * s, (t.half - n) * s], (f) =>
      `rgb(${Math.round(((1 - f * f) ** 2 / (1 + ((f * REACH) / 6.5) ** 2)) * 62)},0,0)`);
  // Verde: rincones, el suelo pegado a las casas, que recibe menos cielo.
  const ink = document.createElement('canvas');
  ink.width = ink.height = SIZE;
  const a = ink.getContext('2d', { willReadFrequently: true })!;
  a.globalCompositeOperation = 'lighter';
  a.strokeStyle = 'rgb(60,0,0)';
  a.lineJoin = 'round';
  a.beginPath();
  for (const b of t.buildings)
    for (const r of b.rings) {
      for (let i = 0; i < r.length; i += 2) a[i ? 'lineTo' : 'moveTo']((r[i] + t.half) * s, (t.half - r[i + 1]) * s);
      a.closePath();
    }
  for (const w of [5, 3.6, 2.4, 1.3]) { a.lineWidth = w * s; a.stroke(); }
  const px = c.getImageData(0, 0, SIZE, SIZE).data, dark = a.getImageData(0, 0, SIZE, SIZE).data, both = new Uint8Array(SIZE * SIZE * 2);
  for (let i = 0; i < SIZE * SIZE; i++) { both[i * 2] = px[i * 4]; both[i * 2 + 1] = dark[i * 4]; }
  const tex = new THREE.DataTexture(both, SIZE, SIZE, THREE.RGFormat); // primera fila = norte = z menor
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
