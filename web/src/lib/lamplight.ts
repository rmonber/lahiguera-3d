/** Luz de las farolas sin focos: un mapa visto desde arriba con lo que alumbra cada una (las casas la tapan),
 *  que se suma en el sombreado de todo lo que haya en la calle. De día no cuesta nada. */
import * as THREE from 'three';
import type { Town } from './town';

const SIZE = 2048, REACH = 20, RAYS = 72, CELL = 20, HEAD = 3.3; // m

/** `spots`: [este, norte] de cada bombilla. */
export function lampLight(t: Town, spots: [number, number][]) {
  const uniforms = {
    lampMap: { value: draw(t, spots) },
    lampGround: { value: ground(t) },
    lampNight: { value: 0 },
  };
  const size = (2 * t.half).toFixed(1), step = t.step.toFixed(1), n = t.n.toFixed(1);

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
      s.fragmentShader = 'uniform sampler2D lampMap; uniform float lampNight; varying vec4 vLamp;\n'
        + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (lampNight > 0.0) {
            float ll = texture2D(lampMap, vLamp.xy / ${size} + 0.5).r;
            ll *= 1.0 - smoothstep(2.4, 7.5, vLamp.z); // por encima de la bombilla se apaga
            ll *= 1.0 - smoothstep(${(HEAD - 0.6).toFixed(1)}, ${HEAD.toFixed(1)}, vLamp.z) * clamp(vLamp.w * 2.0, 0.0, 1.0); // tejados, no
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.6, 0.27) * (ll * lampNight * 1.5);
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
  const tex = new THREE.DataTexture(Uint16Array.from(t.heights, (h) => THREE.DataUtils.toHalfFloat(h)), t.n, t.n, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function draw(t: Town, spots: [number, number][]) {
  const walls = new Map<string, number[][]>();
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
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const c = cv.getContext('2d', { willReadFrequently: true })!, s = SIZE / (2 * t.half);
  c.globalCompositeOperation = 'lighter';
  for (const [e0, n0] of spots) {
    const near = new Set<number[]>();
    for (let x = Math.floor((e0 - REACH) / CELL); x <= Math.floor((e0 + REACH) / CELL); x++)
      for (let y = Math.floor((n0 - REACH) / CELL); y <= Math.floor((n0 + REACH) / CELL); y++)
        for (const w of walls.get(`${x},${y}`) ?? []) near.add(w);
    // Tres veces desde puntos algo separados: así las sombras tienen el borde suave.
    for (const [je, jn] of [[0.35, 0], [-0.18, 0.3], [-0.18, -0.3]]) {
      const e = e0 + je, n = n0 + jn;
      const x0 = (e + t.half) * s, y0 = (t.half - n) * s;
      c.beginPath();
      for (let i = 0; i < RAYS; i++) {
        const a = (i / RAYS) * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
        let d = REACH;
        for (const [ax, ay, bx, by] of near) {
          const ex = bx - ax, ey = by - ay, det = ex * dy - ey * dx;
          if (Math.abs(det) < 1e-9) continue;
          const k = (ex * (ay - n) - ey * (ax - e)) / det, u = (dx * (ay - n) - dy * (ax - e)) / det;
          if (k > 0 && k < d && u >= 0 && u <= 1) d = k;
        }
        d = Math.min(d + 0.5, REACH); // que alcance la propia pared
        c.lineTo(x0 + dx * d * s, y0 - dy * d * s);
      }
      const g = c.createRadialGradient(x0, y0, 0, x0, y0, REACH * s);
      for (let i = 0; i <= 10; i++) {
        const f = i / 10, v = (1 - f * f) ** 2 / (1 + ((f * REACH) / 6.5) ** 2);
        g.addColorStop(f, `rgb(${Math.round(v * 62)},0,0)`);
      }
      c.fillStyle = g;
      c.fill();
    }
  }
  const px = c.getImageData(0, 0, SIZE, SIZE).data, red = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < red.length; i++) red[i] = px[i * 4];
  const tex = new THREE.DataTexture(red, SIZE, SIZE, THREE.RedFormat); // primera fila = norte = z menor
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
