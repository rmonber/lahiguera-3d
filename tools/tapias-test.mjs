// Tapias: capturas desde sus extremos, y que cierren el paso sin cortar la calle. Solo en desarrollo.
// Uso: node tapias-test.mjs http://ip:8130 [1/2]. Capturas out/ta-*.png
import { chromium } from 'playwright';
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number);
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 900, height: 650 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":1}'));
const page = await context.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(process.argv[2] ?? 'http://web:4321');
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
console.log(JSON.stringify(await page.evaluate(() => {
  const t = window.town, seen = new Set(), q = [[-1300, -60]], S = 0.2;
  const start = !t.blocked(q[0][0] * S, q[0][1] * S, 0.34);
  while (q.length) {
    const [i, j] = q.pop(), e = i * S, n = j * S, k = `${i},${j}`;
    if (seen.has(k) || e < -300 || e > -236 || n < -48 || n > 0 || t.blocked(e, n, 0.34)) continue;
    seen.add(k); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  const near = (e, n) => [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * S - e, j * S - n) < 0.5; });
  return { start, celdas: seen.size, solarAbierto: near(-262, -21) || near(-256, -28), blasDeOteroAbierta: near(-285, -31), amarguraAbierta: near(-244, -35) };
})));
const views = [['usuario', [-262.9, -13.2], [-259, -20]], ['blas', [-260, -13.4], [-268, -18.5]], ['blas2', [-271.5, -19.2], [-262, -16]], ['esquina', [-256, -8.8], [-264, -19]],
  ['union', [-243.2, -37.5], [-247.5, -36]], ['solar4', [-223.4, -73.8], [-219, -81]], ['delgado', [-24, 160], [-17, 168]], ['aerea', [-252, -8], [-260, -22], -0.7]];
for (const [i, [name, f, to, down]] of views.entries()) {
  if (i % parts !== part - 1) continue;
  await page.evaluate(([f, to, down]) => { const w = window.walker; w.goTo(f[0], f[1], Math.atan2(-(to[0] - f[0]), to[1] - f[1]), down ?? 0); w.aerial = !!down; }, [f, to, down]);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `out/ta-${name}.png`, timeout: 120_000 });
}
await browser.close();
