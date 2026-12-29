// Plaza del 1 de Mayo: consola limpia, capturas del frente a Ramón y Cajal y subida a pie por las escalinatas.
// Uso: node plaza-test.mjs http://web:4321 [1/2]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number); // «1/2» y «2/2» reparten las capturas para lanzarlas a la vez
let turn = 0;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1200, height: 750 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":1}'));
const page = await context.newPage();
let problems = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) { problems++; console.log(m.type(), m.text().slice(0, 300)); } });
page.on('pageerror', (e) => { problems++; console.log('pageerror', e.message); });
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
// s: metros por el muro; d: hacia dentro de la plaza; look: giro respecto a mirar de frente a la plaza.
const go = (s, d, look, pitch, aerial = false) => page.evaluate(([s, d, look, pitch, aerial]) => {
  const t = window.town, a = [78.1, -39.4], u = [0.9536, 0.3011];
  const e = a[0] + u[0] * s - u[1] * d + 412981 - t.origin[0], n = a[1] + u[1] * s + u[0] * d + 4203038 - t.origin[1];
  window.walker.goTo(e, n, Math.atan2(u[1], u[0]) + look, pitch);
  window.walker.aerial = aerial;
}, [s, d, look, pitch, aerial]);
const shot = async (name) => { await page.waitForTimeout(3500); await page.screenshot({ path: `out/plaza-${name}.png`, timeout: 180_000 }); };
// En metros de referencia: punto, giro (0 = norte, +π/2 = oeste) e inclinación.
const view = async (name, e, n, yaw, pitch, aerial = false) => {
  if (turn++ % parts !== part - 1) return;
  await page.evaluate(([e, n, yaw, pitch, aerial]) => {
    const t = window.town;
    window.walker.goTo(e + 412981 - t.origin[0], n + 4203038 - t.origin[1], yaw, pitch);
    window.walker.aerial = aerial;
  }, [e, n, yaw, pitch, aerial]);
  await shot(name);
};
await view('frente', 90.9, -44, 0.2, 0.05);
await view('entrada-oeste', 77.5, -36, -1.6, -0.15);
await view('entrada-este', 99, -28, 1.9, -0.15);
await view('desde-dentro', 84, -25, 3.1, -0.05);
await view('escaleras-medio', 77, 2, 0, -0.2);
await view('plaza-pequena', 75, 13, 0, -0.1);
await view('escaleras-medio-desde-abajo', 76, 16, 3.14, -0.12);
await view('escaleras-atras', 66, 36, -1.9, -0.1);
await view('aerea', 85, -45, 0.2, -0.75, true);
const h = await page.evaluate(() => {
  const t = window.town;
  return [-30, -20, -10, 0, 5, 10, 15, 20, 25, 28, 30, 32, 34].map((n) =>
    `${n}: ${t.height(75 + 412981 - t.origin[0], n + 4203038 - t.origin[1]).toFixed(2)}`);
});
console.log('alturas de sur a norte', h.join(' | '));
// Que se pueda pasar por cada escalera: [nombre, desde, hasta] en metros de referencia.
const closed = await page.evaluate(() => {
  const t = window.town;
  // Cada recorrido es una línea quebrada; en Ramón y Cajal se entra rodeando la barandilla de la acera.
  return [['oeste', [86, -39.9], [84.2, -38.5], [81.7, -39.2], [80.2, -34.5]], ['centro', [85.6, -40.3], [87, -37.6], [89.2, -36.8], [87.7, -32.2]],
    ['este', [93.6, -37.9], [94.2, -35.3], [96.2, -34.6], [94.7, -30]], ['ladrillo', [77, 5], [76.3, 13]], ['piedra', [73.8, 26], [72.9, 34]]]
    .filter(([, ...path]) => path.slice(1).some((b, i) => {
      const a = path[i];
      for (let k = 0; k <= 1; k += 0.02)
        if (t.blocked(a[0] + (b[0] - a[0]) * k + 412981 - t.origin[0], a[1] + (b[1] - a[1]) * k + 4203038 - t.origin[1], 0.3)) return true;
      return false;
    })).map((x) => x[0]);
});
console.log('escaleras cerradas al paso:', closed.join(', ') || 'ninguna');
console.log(`errores y avisos en consola: ${problems}`);
await browser.close();
