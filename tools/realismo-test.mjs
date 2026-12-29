// Efectos realistas: consola limpia, coste y parejas de capturas sin/con. Solo en desarrollo.
// Uso: node realismo-test.mjs http://ip:8130 [1/2 | coste]. Capturas out/re-<sitio>-{sin,con}.png
import { chromium } from 'playwright';
const arg = process.argv[3] ?? '1/1', [part, parts] = arg.split('/').map(Number);
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 700, height: 500 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"nubes","hour":1}'));
const page = await context.newPage();
let problems = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) { problems++; console.log(m.type(), m.text().slice(0, 900)); } });
page.on('pageerror', (e) => { problems++; console.log('pageerror', e.message); });
await page.goto(process.argv[2] ?? 'http://web:4321');
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
// sitio: [desde], [hacia], inclinación, hora (1 mediodía, 2 atardecer, 3 noche), tiempo
const views = [['amargura', [-262.9, -13.2], [-259, -20], 0, 1, 'nubes'], ['cajal', [-205, -92], [-160, -84], 0, 2, 'nubes'], ['lluvia', [-205, -92], [-160, -84], -0.15, 1, 'lluvia'],
  ['noche', [-205, -92], [-160, -84], 0, 3, 'despejado'], ['plaza', [90.9, -44], [85, -20], 0, 1, 'nubes'], ['lejos', [-150, -124], [-60, -230], 0.02, 2, 'despejado'], ['muro', [-246, -34.5], [-250.5, -33], -0.05, 1, 'despejado']];
// Otras vistas: "nombre:x,y,xh,yh,inclinación,hora,tiempo[,aérea]", separadas por ";" (todas en una sola página).
if (arg.includes(':')) views.splice(0, views.length, ...arg.split(';').map((v) => {
  const [n, r] = v.split(':'), [x, y, a, b, p, h, w, air] = r.split(',');
  return [n, [+x, +y], [+a, +b], +p, +h, w, !!air];
}));
const setup = (v) => page.evaluate(([, f, to, pitch, hour, weather, air]) => {
  const { prefs } = window;
  prefs.weather = weather;
  for (let k = 0; k < 4 && prefs.hour !== hour; k++) document.getElementById('time').click();
  window.walker.goTo(f[0], f[1], Math.atan2(-(to[0] - f[0]), to[1] - f[1]), pitch);
  if (air) document.getElementById('aerial').click();
}, v);
if (arg === 'coste') {
  // Triángulos que se dibujan, por tipo de malla.
  await setup(views[1]);
  console.log(await page.evaluate(() => {
    const { scene, cam } = window, count = new Map();
    scene.updateMatrixWorld();
    const top = (o) => { let a = o; while (a.parent && a.parent !== scene) a = a.parent; return `${scene.children.indexOf(a)}/${o.isInstancedMesh ? 'copias' : 'malla'}/${o.material.userData?.luz ?? ''}`; };
    scene.traverseVisible((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, n = ((g.index ?? g.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1);
      const c = count.get(top(o)) ?? [0, 0]; c[0] += n; c[1]++; count.set(top(o), c);
    });
    return [...count].sort((a, b) => b[1][0] - a[1][0]).slice(0, 9).map(([k, [n, m]]) => `${k}: ${Math.round(n / 1000)} mil en ${m}`).join(' | ');
  }));
  views.push(['nubes', [-205, -92], [-160, -84], 0.9, 1, 'nubes']);
  for (const i of [1, views.length - 1]) {
    await setup(views[i]);
    await page.waitForTimeout(1500);
    console.log(views[i][0], await page.evaluate(() => {
      const { renderer, scene, cam, fx, light } = window, gl = renderer.getContext(), px = new Uint8Array(4), out = {};
      renderer.setAnimationLoop(null);
      renderer.shadowMap.enabled = false; // como en el móvil
      renderer.setPixelRatio(2.2); // pesan los píxeles, no la geometría
      const run = () => { const t0 = performance.now(); renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t0; };
      for (const v of [0, 1]) { fx.value = v; light(); run(); }
      const all = [[], []];
      for (let k = 0; k < 10; k++) { fx.value = k % 2; all[k % 2].push(run()); }
      const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
      const [a, b] = all.map(mid);
      return `sin ${a.toFixed(0)} ms, con ${b.toFixed(0)} ms (+${Math.round((b / a - 1) * 100)} %), ${renderer.info.render.calls} llamadas`;
    }));
    await page.reload(); await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  }
} else
  for (const [i, v] of views.entries()) {
    if (!arg.includes(':') && i % parts !== part - 1) continue;
    await setup(v);
    for (const on of [0, 1]) {
      await page.evaluate((x) => { window.fx.value = x; window.light(); }, on);
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `out/re-${v[0]}-${on ? 'con' : 'sin'}.png`, timeout: 120_000 });
    }
  }
console.log(`errores y avisos: ${problems}`);
await browser.close();
