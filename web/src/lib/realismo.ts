/** Efectos de luz dentro de la única pasada de dibujo: no hay filtros de pantalla completa, que en el móvil salen caros.
 *  Tono de cine (ACES), rincones en sombra, aire con luz del Sol, cristales y agua que reflejan el cielo, suelo mojado
 *  con charcos, hojas a contraluz y halo de las farolas. El relieve de los materiales está en textures.ts.
 *  Va después de `lampLight().apply()`: usa su posición en el mundo (`lw`), `vLamp` y su mapa (verde = rincones). */
import * as THREE from 'three';
import type { Luz as Cartel } from './fachada';

/** 1 = efectos encendidos. Lo comparten todos los materiales y el cielo. */
export const fx = { value: 1 };

/** Lo que refleja o deja pasar un material: `m.userData.luz`. */
export type Luz = 'vidrio' | 'chapa' | 'agua' | 'hoja' | 'suelo';

/** Brillo de cada acabado: cuánto refleja y cómo de pulido es (más = destello más pequeño). Lo demás es mate.
 *  Con `oscuro` solo brilla lo oscuro: mallas que juntan hierro y madera con paredes de cal. */
const BRILLO = {
  barniz: { fuerza: 0.5, pulido: 40 }, metal: { fuerza: 0.6, pulido: 28 }, azulejo: { fuerza: 0.55, pulido: 140 },
  plastico: { fuerza: 0.25, pulido: 14 }, oscuro: { fuerza: 0.5, pulido: 30, oscuro: true },
};
/** Da brillo a un material: `m.userData.brillo`. */
export function pulir<M extends THREE.Material>(m: M, brillo: keyof typeof BRILLO): M { m.userData.brillo = brillo; return m; }

type SkyUniforms = Record<'zenith' | 'horizon' | 'glow' | 'sunDir' | 'cover' | 'haze', THREE.IUniform>;

const COMMON = /* glsl */`
  uniform float fx, airCover, airHaze, wet, seconds; uniform vec3 airHorizon, airZenith, airGlow, sunWay; varying vec3 vRay;
  // Curva ACES (ajuste de Narkowicz), mezclada con el color original para no cambiar los tonos de las fachadas.
  vec3 cine(vec3 c) {
    vec3 x = c * 1.08, a = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    return mix(min(c, 1.0), a, 0.65);
  }
  // El mismo cielo que sky.ts, sin nubes: cerca del suelo, casas de enfrente en vez de horizonte.
  vec3 cielo(vec3 d) {
    float s = max(dot(d, sunWay), 0.0), s2 = s * s, s8 = s2 * s2 * s2 * s2;
    vec3 c = mix(airHorizon, airZenith, sqrt(max(d.y, 0.0))) + airGlow * (s8 * 0.18 + pow(s, 260.0) * 1.6) * (1.0 - airCover * 0.8);
    return c * mix(0.42, 1.0, smoothstep(0.0, 0.3, d.y));
  }
`;

/** Destello del Sol (solo donde da: `sol` ya trae la sombra) y cielo reflejado, borroso y más fuerte de lado. */
const gloss = (fuerza: string, pulido: number) => `
  {
    float g = ${fuerza};
    vec3 H = normalize(sunWay - V), R = reflect(V, N);
    float sol = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.02), 0.0, 1.0) * step(0.0, sunWay.y);
    outgoingLight += sol * g * pow(max(dot(N, H), 0.0), ${pulido.toFixed(1)}) * 0.3 * (0.35 + 0.65 * airGlow);
    outgoingLight += mix(airHorizon, airZenith, sqrt(max(R.y, 0.0))) * mix(0.35, 1.0, smoothstep(-0.1, 0.4, R.y)) * g * (0.05 + 0.3 * F);
  }`;

const SHADE: Record<Luz, string> = {
  vidrio: `outgoingLight = mix(outgoingLight, cielo(reflect(V, N)), 0.12 + 0.7 * F);`,
  chapa: `outgoingLight += cielo(reflect(V, N)) * (0.05 + 0.5 * F);`,
  hoja: `outgoingLight += diffuseColor.rgb * airGlow * pow(max(dot(V, sunWay), 0.0), 3.0) * 0.45;`,
  agua: `
    vec2 q = vLamp.xy * 2.2; float t = seconds;
    vec2 r1 = q + vec2(sin(q.y * 1.7 + t), cos(q.x * 1.9 - t * 0.8)), r2 = q * 1.7 - vec2(cos(q.y * 1.3 - t * 0.7), sin(q.x * 1.5 + t * 1.1));
    float net = pow(1.0 - abs(sin(r1.x) * cos(r2.y)), 5.0); // red de luz del fondo
    outgoingLight *= 0.82 + net * 0.75;
    vec3 M = normalize(vec3(cos(r1.x) * 0.05, 1.0, sin(r2.y) * 0.05));
    float Fa = 0.03 + 0.97 * pow(1.0 - clamp(-dot(V, M), 0.0, 1.0), 5.0);
    outgoingLight = mix(outgoingLight, cielo(reflect(V, M)), Fa);`,
  suelo: `
    if (wet > 0.0 && vLamp.w > 0.5) {
      vec2 q = vLamp.xy; // manchas irregulares de unos pocos metros
      float w = sin(q.x * 0.71 + sin(q.y * 0.53) * 2.0) * sin(q.y * 0.63 + sin(q.x * 0.47) * 2.0) + 0.3 * sin(q.x * 2.3 + q.y * 1.7) * sin(q.y * 2.9 - q.x);
      float charco = smoothstep(0.42, 0.62, w) * smoothstep(0.985, 0.998, vLamp.w);
      vec3 M = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.5 + 0.5 * charco));
      float Fw = 0.03 + 0.97 * pow(1.0 - clamp(-dot(V, M), 0.0, 1.0), 5.0);
      outgoingLight *= 1.0 - wet * (0.32 + 0.2 * charco);
      outgoingLight += cielo(reflect(V, M)) * Fw * wet * (0.35 + 0.65 * charco);
    }`,
};

export function realism(sky: SkyUniforms) {
  const uniforms = {
    fx, airHorizon: sky.horizon, airZenith: sky.zenith, airGlow: sky.glow, sunWay: sky.sunDir, airCover: sky.cover, airHaze: sky.haze,
    wet: { value: 0 }, seconds: { value: 0 },
  };

  function patch(m: THREE.MeshLambertMaterial) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey(), luz = m.userData.luz as Luz | undefined;
    const acabado = m.userData.brillo as keyof typeof BRILLO | undefined, b = acabado && BRILLO[acabado];
    // Los tejados de chapa van en la misma malla que las paredes: se distinguen por su textura.
    const shine = b ? gloss(`${b.fuerza}${'oscuro' in b ? ' * (1.0 - smoothstep(0.03, 0.16, dot(diffuseColor.rgb, vec3(0.333))))' : ''}`, b.pulido)
      : m.userData.chapas ? `if (vSkin.w > 0.5) ${gloss('0.3', 22)}` : '';
    const bump = (m.map?.userData.relieve as number | undefined) ?? 0; // m; negativo = lo claro queda hundido
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r);
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = 'varying vec3 vRay;\n' + s.vertexShader.replace('vec3 ln =', 'vRay = lw.xyz - cameraPosition;\n vec3 ln =');
      let f = COMMON + s.fragmentShader;
      if (bump) f = f.replace('#include <map_fragment>', `#include <map_fragment>\n float relieve = dot(sampledDiffuseColor.rgb, vec3(0.333)) * ${bump.toFixed(4)};`);
      if (f.includes('float relieve')) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec2 dh = vec2(dFdx(relieve), dFdy(relieve)) * fx * (1.0 - smoothstep(9.0, 26.0, vViewPosition.z))
            * (1.0 - smoothstep(0.02, 0.07, max(length(sx), length(sy)))); // de lejos o muy de lado solo daría ruido
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec3 lean = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(max(abs(det), 1e-9) * normal - clamp(lean, -0.9 * abs(det), 0.9 * abs(det)));
        }`);
      f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
        if (fx > 0.5) { // rincones: pie de las paredes y suelo junto a ellas
          float rincon = vLamp.w > 0.4 ? texture2D(lampMap, vLamp.xy / LAMP_SIZE + 0.5).g * (1.0 - smoothstep(0.3, 1.6, vLamp.z))
            : (1.0 - smoothstep(0.0, 1.5, vLamp.z)) * 0.55 * step(abs(vLamp.w), 0.4);
          reflectedLight.indirectDiffuse *= 1.0 - 0.65 * rincon;
          reflectedLight.directDiffuse *= 1.0 - 0.22 * rincon;
        }`);
      f = f.replace('#include <opaque_fragment>', `
        if (fx > 0.5) {
          ${luz || shine ? `vec3 V = normalize(vRay), N = inverseTransformDirection(normal, viewMatrix);
          float F = pow(1.0 - clamp(-dot(V, N), 0.0, 1.0), 5.0);
          ${luz ? SHADE[luz] : ''}${shine}` : ''}
          outgoingLight = cine(outgoingLight);
        }
        #include <opaque_fragment>`);
      // La lejanía toma el resplandor del cielo que tiene detrás, no un gris igual por todas partes.
      f = f.replace('#include <fog_fragment>', `#ifdef USE_FOG
          float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
          vec3 aire = fogColor;
          if (fx > 0.5 && fogFactor > 0.0) {
            float s = max(dot(normalize(vRay), sunWay), 0.0);
            s *= s; s *= s; s *= s;
            aire = sRGBTransferOETF(vec4(min(airHorizon + airGlow * s * 0.18 * (1.0 - airCover * 0.8) * (1.0 - airHaze), 1.0), 1.0)).rgb;
          }
          gl_FragColor.rgb = mix(gl_FragColor.rgb, aire, fogFactor);
        #endif`);
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => `${key}|real:${luz ?? ''}:${bump}:${acabado ?? ''}${m.userData.chapas ?? ''}`;
    m.needsUpdate = true;
  }

  let halos: THREE.Points | undefined;
  const glow = { night: { value: 0 }, size: { value: 600 }, fx };
  return {
    apply(scene: THREE.Scene, carteles: Cartel[]) {
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        for (const m of [(o as THREE.Mesh).material ?? []].flat())
          if (m instanceof THREE.MeshLambertMaterial && !seen.has(m)) { seen.add(m); patch(m); }
      });
      scene.add((halos = haloes(scene, glow, carteles)));
    },
    light(night: number, rain: number) {
      glow.night.value = night;
      uniforms.wet.value = rain > 0 ? 0.55 + 0.45 * rain : 0;
      if (halos) halos.visible = night > 0.02 && fx.value > 0;
    },
    update(now: number, height: number) { uniforms.seconds.value = now % 1000; glow.size.value = height; },
  };
}

/** Halo de cada bombilla y de cada cartel, con su color (el resplandor de una cámara), en un solo dibujo. */
function haloes(scene: THREE.Scene, uniforms: Record<string, THREE.IUniform>, carteles: Cartel[]) {
  const at: THREE.Vector3[] = [], p = new THREE.Vector3(), m = new THREE.Matrix4();
  const add = (v: THREE.Vector3) => { if (!at.some((q) => q.distanceToSquared(v) < 0.5)) at.push(v.clone()); };
  scene.updateMatrixWorld();
  scene.traverse((o) => {
    const mat = (o as THREE.Mesh).material;
    if (!(mat instanceof THREE.MeshLambertMaterial) || mat.emissive.getHexString() !== 'ffc778') return;
    if (o instanceof THREE.InstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); add(p.setFromMatrixPosition(m)); }
    else {
      const v = (o as THREE.Mesh).geometry.getAttribute('position');
      for (let i = 0; i < v.count; i++) add(p.fromBufferAttribute(v, i));
    }
  });
  const tono = at.flatMap(() => [1, 0.72, 0.38, 1]); // color y tamaño
  for (const l of carteles) {
    const { r, g, b } = new THREE.Color(l.color);
    at.push(new THREE.Vector3(l.e, l.y, -l.n));
    tono.push(r * 0.26 * l.k, g * 0.26 * l.k, b * 0.26 * l.k, 2.2);
  }
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float night, size; attribute vec4 tono; varying vec4 vt; varying float a;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        mv.xyz += normalize(-mv.xyz) * 0.35; // por delante de su propia bombilla
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(size * 1.5 * tono.w / d, 3.0, size * 0.3 * tono.w);
        vt = tono;
        a = night * smoothstep(0.6, 3.0, d) * (1.0 - smoothstep(120.0, 420.0, d));
      }`,
    fragmentShader: `
      varying vec4 vt; varying float a;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0, k = max(1.0 - r, 0.0);
        gl_FragColor = vec4(vt.rgb * (k * k * k * 0.5 + pow(k, 12.0) * (vt.w > 1.5 ? 0.0 : 0.5)) * a, 1.0);
      }`,
  });
  const geo = new THREE.BufferGeometry().setFromPoints(at);
  geo.setAttribute('tono', new THREE.Float32BufferAttribute(tono, 4));
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.visible = false;
  return points;
}
