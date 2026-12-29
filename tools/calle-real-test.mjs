// Capturas de las casas apuntadas a mano (lib/amargura.ts). Uso: node calle-real-test.mjs http://web:4321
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
for (const [name, from, to] of [['abajo', [-217, -92], [-228, -68]], ['escalones', [-228.6, -67.5], [-218, -87]], ['ocho', [-227.6, -72], [-223.8, -68.5]],
  ['diez', [-233.5, -62.5], [-228, -61]], ['media', [-232.5, -61], [-238, -44]], ['dieciseis', [-240, -47], [-237, -42.5]], ['arriba', [-242, -41], [-252, -21]], ['bajando', [-259, -16.5], [-245, -36]]]) {
  await page.evaluate(([from, to]) => {
    const t = window.town;
    window.walker.goTo(from[0] + 412981 - t.origin[0], from[1] + 4203038 - t.origin[1], Math.atan2(-(to[0] - from[0]), to[1] - from[1]), 0.08);
  }, [from, to]);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `out/real-${name}.png`, timeout: 180_000 });
}
console.log(`errores y avisos en consola: ${problems}`);
await browser.close();
