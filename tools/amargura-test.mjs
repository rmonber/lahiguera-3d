// ¿Se llega andando a todas las puertas de la calle Amargura, por los escalones y sin colarse por las tapias?
// Capturas out/am-*.png. Solo en desarrollo. Uso: node amargura-test.mjs http://ip:8130
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1200, height: 750 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":1}'));
const page = await context.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(process.argv[2] ?? 'http://web:4321');
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
console.log(JSON.stringify(await page.evaluate(() => {
  const t = window.town, S = 0.2, key = (i, j) => `${i},${j}`, seen = new Set(), q = [[-1160, -340]]; // calzada, a media calle
  while (q.length) { // relleno por la calle, solo dentro de su recuadro
    const [i, j] = q.pop(), e = i * S, n = j * S;
    if (seen.has(key(i, j)) || e < -263 || e > -212 || n < -92 || n > -13 || t.blocked(e, n, 0.34)) continue;
    seen.add(key(i, j));
    q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  const near = (e, n) => [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * S - e, j * S - n) < 0.8; });
  const doors = { 24: [-256.7, -16.1], 22: [-251.8, -22.7], 20: [-247.6, -28.4], 18: [-243.7, -34], 16: [-238.6, -41.8], 14: [-236.1, -46.7],
    12: [-233, -53.1], 10: [-229.7, -60], 8: [-224.6, -70.5], 6: [-223.8, -72.2], 2: [-217.7, -84.3] };
  let jump = 0;
  for (let k = 0; k < 400; k++) { // por los escalones, a la izquierda de la barandilla
    const f = k / 400, e = -224.94 + f * 8.05, n = -71.82 - f * 16;
    jump = Math.max(jump, Math.abs(t.height(e + 0.012, n - 0.023) - t.height(e, n)));
  }
  return { celdas: seen.size, sinPaso: Object.entries(doors).filter(([, [e, n]]) => !near(e - 0.4, n - 0.2)).map(([k]) => k),
    solarAbierto: near(-216, -76), corralAbierto: near(-248, -42), ladosDeLaEscalera: [near(-221.7, -78.6), near(-222.9, -79.2)], esquinaCerrada: !near(-229.5, -72.5), escalonMasAlto: +jump.toFixed(2) };
})));
for (const [name, from, to] of [['subida', [-216, -94.6], [-223.5, -79]], ['bajada', [-228.3, -65], [-219.5, -84]], ['esquina', [-227.2, -64.6], [-230.6, -72.5]],
  ['muro', [-218.6, -97.5], [-214.5, -88.5]], ['6', [-227.6, -74.2], [-222.6, -72.8]]]) {
  await page.evaluate(([f, to]) => window.walker.goTo(f[0], f[1], Math.atan2(-(to[0] - f[0]), to[1] - f[1]), 0.12), [from, to]);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `out/am-${name}.png`, timeout: 120_000 });
}
await browser.close();
