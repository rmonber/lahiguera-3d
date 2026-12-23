// Andar por calzada, acera y campo con el sonido encendido. Uso: node suelo-test.mjs http://ip:8130
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 700, height: 500 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"quality":"baja","weather":"lluvia"}'));
const page = await context.newPage();
let problems = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(m.text().slice(0, 200)); } });
page.on('pageerror', (e) => { problems++; console.log(e.message); });
await page.goto(url);
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
await page.mouse.click(300, 250);
await page.evaluate(() => document.exitPointerLock());
const spawn = await page.evaluate(() => window.walker.town.spawn());
for (const [name, e, n] of [['calle', spawn[0], spawn[1]], ['campo', 450, 450]]) {
  await page.evaluate(([e, n]) => { window.walker.goTo(e, n); window.walker.keys.add('KeyW'); }, [e, n]);
  await page.waitForTimeout(6000);
  console.log(name, '→', await page.evaluate(() => window.sound.ground));
  await page.screenshot({ path: `out/suelo-${name}.png`, timeout: 180_000 });
  await page.evaluate(() => window.walker.release());
}
await browser.close();
console.log(`errores y avisos: ${problems}`);
