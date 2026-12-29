// Capturas de las casas apuntadas a mano (lib/calles.ts). Uso: node calle-real-test.mjs http://web:4321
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
// Desde un punto de la calle (metros de referencia) mirando hacia otro.
for (const [name, from, to] of [['abajo', [-222, -76], [-240, -38]], ['media', [-233, -55], [-240, -38]], ['arriba', [-246, -36], [-258, -14]], ['frente', [-236, -58], [-229, -62]]]) {
  await page.evaluate(([from, to]) => {
    const t = window.town;
    window.walker.goTo(from[0] + 412981 - t.origin[0], from[1] + 4203038 - t.origin[1], Math.atan2(-(to[0] - from[0]), to[1] - from[1]), 0.08);
  }, [from, to]);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `out/real-${name}.png`, timeout: 180_000 });
}
console.log(`errores y avisos en consola: ${problems}`);
await browser.close();
