// Plaza del 1 de Mayo: consola limpia, capturas del frente a Ramón y Cajal y subida a pie por las escalinatas.
// Uso: node plaza-test.mjs http://web:4321
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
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
await go(11, -8, 0, 0.05); await shot('frente');
await go(3.5, -5, -0.25, 0.1); await shot('entrada');
await go(24, -4, 0.95, 0.02); await shot('desde-la-calle');
await go(11, 9, Math.PI, -0.1); await shot('desde-dentro');
await go(11, -12, 0, -0.6, true); await shot('aerea');
const h = await page.evaluate(() => {
  const t = window.town, u = [0.9536, 0.3011];
  return [-1, 0.15, 0.75, 1.35, 3, 20].map((d) => {
    const e = 78.1 + u[0] * 11.35 - u[1] * d + 412981 - t.origin[0], n = -39.4 + u[1] * 11.35 + u[0] * d + 4203038 - t.origin[1];
    return `${d} m: ${(t.height(e, n) - t.ground(e, n)).toFixed(2)}${t.blocked(e, n) ? ' (cerrado)' : ''}`;
  });
});
console.log('escalinata central', h.join(' | '));
console.log(`errores y avisos en consola: ${problems}`);
await browser.close();
