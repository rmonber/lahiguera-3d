// El Sol y la Luna recién salidos, mirando hacia donde están, con el reloj fijado. Uso: node astros-test.mjs http://web:4321
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// Hora UTC y acimut (grados) del astro en ese momento.
const CASES = [['luna-saliendo', '2026-12-26T20:12:00Z', 60], ['luna-alta', '2026-12-26T21:30:00Z', 72], ['sol-saliendo', '2026-12-26T07:40:00Z', 120]];
let problems = 0;
for (const [name, when, az] of CASES) {
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":0}'));
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) { problems++; console.log(m.text().slice(0, 300)); } });
  page.on('pageerror', (e) => { problems++; console.log('pageerror', e.message); });
  await page.clock.setFixedTime(new Date(when));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  // Desde el aire, para que no lo tapen las casas; el giro va al revés que el acimut.
  await page.evaluate((az) => { window.walker.goTo(0, 0, (-az * Math.PI) / 180, 0); window.walker.aerial = true; window.walker.pitch = 0; }, az);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `out/${name}.png`, timeout: 180_000 });
  await context.close();
}
await browser.close();
console.log(`errores y avisos en consola: ${problems}`);
