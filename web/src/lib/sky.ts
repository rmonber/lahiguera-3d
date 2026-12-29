/** Cielo: degradado, Sol, Luna con su fase, nubes, estrellas reales, lluvia y nieve.
 *  El cielo se dibuja en el plano lejano (z = w), así no depende de la distancia de dibujado. */
import * as THREE from 'three';
import { fx } from './realismo';
import { apparent, starMatrix } from './sun';
import type { Weather } from './weather';

const FAR = 'vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * dir, 1.0); gl_Position = p.xyww;';

/** Ruido repetible para las nubes, generado una sola vez. */
function noise(size = 128) {
  const data = new Uint8Array(size * size * 4);
  const layers = [8, 16, 32, 64].map((n) => ({ n, v: Array.from({ length: n * n }, () => Math.random()) }));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let sum = 0, weight = 0.53;
      for (const { n, v } of layers) {
        const fx = (x / size) * n, fy = (y / size) * n, x0 = fx | 0, y0 = fy | 0;
        const sx = (fx - x0) ** 2 * (3 - 2 * (fx - x0)), sy = (fy - y0) ** 2 * (3 - 2 * (fy - y0));
        const at = (i: number, j: number) => v[((y0 + j) % n) * n + ((x0 + i) % n)];
        sum += weight * ((at(0, 0) * (1 - sx) + at(1, 0) * sx) * (1 - sy) + (at(0, 1) * (1 - sx) + at(1, 1) * sx) * sy);
        weight /= 2;
      }
      data.fill(Math.min(255, sum * 255), (y * size + x) * 4, (y * size + x) * 4 + 4);
    }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function dome() {
  const uniforms = {
    zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
    cloudColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
    moonDir: { value: new THREE.Vector3(0, -1, 0) }, night: { value: 0 }, cover: { value: 0 }, haze: { value: 0 },
    flash: { value: 0 }, drift: { value: new THREE.Vector2() }, clouds: { value: noise() }, fx,
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vDir; void main() { vec3 dir = position; vDir = dir; ${FAR} }`,
    fragmentShader: `
      uniform vec3 zenith, horizon, glow, cloudColor, sunDir, moonDir;
      uniform float night, cover, haze, flash, fx;
      uniform vec2 drift;
      uniform sampler2D clouds;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 col = mix(horizon, zenith, sqrt(max(d.y, 0.0)));
        // Sol (ampliado para que se vea) y su resplandor.
        float s = max(dot(d, sunDir), 0.0);
        col += glow * (pow(s, 8.0) * 0.18 + pow(s, 200.0) * 0.5) * (1.0 - cover * 0.8);
        col = mix(col, vec3(1.0, 0.96, 0.82), smoothstep(0.99983, 0.9999, dot(d, sunDir)) * step(0.0, d.y));
        // Luna: una esfera iluminada desde donde está el Sol, así sale la fase.
        const float R = 0.028;
        if (dot(d, moonDir) > 0.98 && d.y > 0.0) {
          vec3 right = normalize(cross(moonDir, vec3(0.0, 1.0, 0.001))), up = cross(right, moonDir);
          vec2 p = vec2(dot(d, right), dot(d, up)) / R;
          float r = dot(p, p);
          if (r < 1.0) {
            vec3 n = p.x * right + p.y * up - sqrt(1.0 - r) * moonDir;
            float light = smoothstep(-0.05, 0.25, dot(n, sunDir));
            float stain = texture2D(clouds, p * 0.22 + 0.5).r;
            vec3 face = vec3(0.86, 0.86, 0.82) * (0.72 + 0.45 * stain);
            col = mix(col, face, (light * (0.55 + 0.45 * night) + 0.03 * night) * smoothstep(1.0, 0.8, r));
          }
          col += vec3(0.05, 0.06, 0.09) * night * pow(max(dot(d, moonDir), 0.0), 3000.0);
        }
        if (cover > 0.02 && d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.15) * 0.22 + drift;
          float n = texture2D(clouds, uv).r * 0.7 + texture2D(clouds, uv * 2.7 + drift).r * 0.3;
          float edge = 0.78 - cover * 0.72;
          float thick = smoothstep(edge, edge + 0.22, n);
          thick = max(thick, smoothstep(0.75, 1.0, cover));
          vec3 cloud = cloudColor * (1.12 - 0.35 * n);
          if (fx > 0.5 && thick > 0.0) { // volumen: más gris donde hay nube entre el punto y el Sol, y borde encendido
            float n2 = texture2D(clouds, uv + sunDir.xz * 0.035).r * 0.7 + texture2D(clouds, uv * 2.7 + drift + sunDir.xz * 0.06).r * 0.3;
            cloud *= 1.0 - clamp((n2 - edge) * 0.9, 0.0, 0.3) + clamp((n - n2) * 0.9, -0.15, 0.2);
            cloud += glow * pow(s, 12.0) * (1.0 - thick) * 0.5;
          }
          col = mix(col, cloud, thick * smoothstep(0.0, 0.12, d.y));
        }
        col = mix(col, horizon, haze);
        gl_FragColor = vec4(col + flash, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), material);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

function stars() {
  const uniforms = { eq: { value: new THREE.Matrix3() }, shine: { value: 0 }, ratio: { value: 1 } };
  const geo = new THREE.BufferGeometry();
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform mat3 eq; uniform float shine, ratio; attribute float mag; varying float a;
      void main() {
        vec3 dir = eq * position;
        ${FAR}
        float bright = clamp((5.4 - mag) / 4.0, 0.12, 1.3);
        gl_PointSize = (1.2 + bright * 1.8) * ratio;
        a = shine * min(bright + 0.15, 1.0) * smoothstep(0.0, 0.15, dir.y);
      }`,
    fragmentShader: `
      varying float a;
      void main() { if (a <= 0.0) discard; gl_FragColor = vec4(0.92, 0.94, 1.0, a * smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5))); }`,
  });
  const points = new THREE.Points(geo, material);
  points.renderOrder = -9;
  points.frustumCulled = false;
  points.visible = false;
  fetch('/data/stars.bin')
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((buf) => {
      const raw = new Int16Array(buf), n = raw.length / 3;
      const pos = new Float32Array(n * 3), mag = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const ra = (raw[i * 3] / 32767) * Math.PI, dec = (raw[i * 3 + 1] / 32767) * (Math.PI / 2);
        pos.set([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], i * 3);
        mag[i] = raw[i * 3 + 2] / 100;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
    })
    .catch((err) => console.warn('Sin estrellas:', err.message));
  return { points, uniforms };
}

/** Lluvia (rayas) o nieve (puntos) en una caja que acompaña a la cámara; todo se mueve en la tarjeta gráfica. */
function falling(count: number, snow: boolean) {
  const per = snow ? 1 : 2;
  const pos = new Float32Array(count * per * 3), tail = new Float32Array(count * per);
  for (let i = 0; i < count; i++) {
    const p = [Math.random(), Math.random(), Math.random()];
    for (let k = 0; k < per; k++) {
      pos.set(p, (i * per + k) * 3);
      tail[i * per + k] = k;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('tail', new THREE.BufferAttribute(tail, 1));
  const uniforms = { time: { value: 0 }, wind: { value: new THREE.Vector2() }, ratio: { value: 1 }, light: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time, ratio; uniform vec2 wind; attribute float tail;
      const vec3 box = vec3(36.0, 24.0, 36.0);
      void main() {
        float fall = ${snow ? '1.3' : '13.0'};
        vec3 move = vec3(wind.x, -fall, wind.y);
        vec3 p = position * box + move * time;
        ${snow ? 'p.xz += vec2(sin(time + position.y * 40.0), cos(time * 0.8 + position.x * 40.0)) * 0.4;' : ''}
        p = mod(p - cameraPosition + box * 0.5, box) - box * 0.5 + cameraPosition;
        ${snow ? '' : 'p -= tail * move * 0.035;'}
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = ${snow ? 'clamp(34.0 / -mv.z, 1.0, 7.0) * ratio' : '1.0'};
      }`,
    fragmentShader: `
      uniform float light;
      void main() {
        ${snow ? 'if (length(gl_PointCoord - 0.5) > 0.5) discard;' : ''}
        gl_FragColor = vec4(vec3(${snow ? '0.95, 0.97, 1.0' : '0.62, 0.7, 0.82'}) * light, ${snow ? '0.9' : '0.45'});
      }`,
  });
  const mesh = snow ? new THREE.Points(geo, material) : new THREE.LineSegments(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, uniforms, count: count * per };
}

const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
// Radios con que se dibujan (la Luna, R en el sombreador) y los reales, en radianes.
const SUN_R = 0.017, MOON_R = 0.028, REAL_R = 0.0046;
/** Dirección en la que se dibuja. Como el disco va ampliado, cerca del horizonte se baja la diferencia de radios:
 *  así su borde asoma y desaparece cuando lo hace el de verdad. */
function toDir(v: THREE.Vector3, { alt, az }: { alt: number; az: number }, radius: number) {
  const seen = apparent(alt);
  alt = seen - (radius - REAL_R) * clamp(1 - seen / 0.09);
  return v.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
}

export function buildSky(touch: boolean) {
  const sky = dome(), night = stars();
  const rain = falling(touch ? 1100 : 2200, false), snow = falling(touch ? 900 : 1800, true);
  const group = new THREE.Group();
  group.add(sky.mesh, night.points, rain.mesh, snow.mesh);
  let now: Weather | null = null, strike = 8;

  /** Colores del cielo para una hora y un tiempo. Devuelve el color del horizonte, que es el de la niebla. */
  function set(date: Date, s: { alt: number; az: number }, m: { alt: number; az: number }, w: Weather) {
    now = w;
    const day = clamp((s.alt + 0.1) / 0.3);
    const warm = day * (1 - clamp(s.alt / 0.35)); // amanecer y atardecer
    const grey = clamp((w.cloud - 0.6) / 0.4) * 0.85 + w.fog * 0.15;
    const u = sky.uniforms;
    const dull = mix('#141a26', w.storm ? '#6d747e' : '#a9b1ba', day);
    u.zenith.value.copy(mix('#050914', '#4f8fd0', day).lerp(dull, grey));
    u.horizon.value.copy(mix('#111a30', '#a8cbe6', day).lerp(new THREE.Color('#f0a46a'), warm * 0.7).lerp(dull, grey));
    u.glow.value.copy(mix('#ff8a3c', '#fff2d0', 1 - warm)).multiplyScalar(day);
    u.cloudColor.value.copy(mix('#1c2334', '#f2f4f7', day).lerp(new THREE.Color('#ffb98a'), warm * 0.6)
      .lerp(mix('#10151f', w.storm ? '#59606b' : '#b4bbc4', day), grey));
    toDir(u.sunDir.value, s, SUN_R);
    toDir(u.moonDir.value, m, MOON_R);
    u.night.value = 1 - day;
    u.cover.value = w.cloud;
    u.haze.value = w.fog;
    const clear = (1 - clamp((s.alt + 0.21) / 0.15)) * (1 - w.cloud * 0.95) * (1 - w.fog);
    night.uniforms.shine.value = clear;
    night.points.visible = clear > 0.01;
    night.uniforms.eq.value.set(...(starMatrix(date) as [number, number, number, number, number, number, number, number, number]));
    for (const [drop, amount] of [[rain, w.rain], [snow, w.snow]] as const) {
      drop.mesh.visible = amount > 0;
      drop.mesh.geometry.setDrawRange(0, Math.round(drop.count * amount / 2) * 2);
      drop.uniforms.wind.value.set(w.wind[0] * 0.5, w.wind[1] * 0.5);
      drop.uniforms.light.value = 0.35 + 0.65 * day;
    }
    return u.horizon.value;
  }

  /** Cada fotograma: deriva de las nubes, caída y relámpagos. Devuelve el brillo del relámpago. */
  function update(seconds: number, dt: number, ratio: number) {
    if (!now) return 0;
    const u = sky.uniforms;
    u.drift.value.x -= (now.wind[0] + 0.5) * dt * 0.0012;
    u.drift.value.y -= now.wind[1] * dt * 0.0012;
    night.uniforms.ratio.value = ratio;
    for (const drop of [rain, snow]) {
      drop.uniforms.time.value = seconds % 1000;
      drop.uniforms.ratio.value = ratio;
    }
    let flash = u.flash.value * Math.exp(-dt * 7);
    if (now.storm && (strike -= dt) < 0) {
      strike = 7 + Math.random() * 14;
      flash = 0.45;
    }
    u.flash.value = flash < 0.005 ? 0 : flash;
    return u.flash.value;
  }

  return { group, set, update, uniforms: sky.uniforms };
}
