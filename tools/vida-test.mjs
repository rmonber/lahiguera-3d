// Coches, gatos, golondrinas y humo. Solo en desarrollo. Uso: node vida-test.mjs http://ip:8130
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let problems = 0;
for (const season of process.argv[3] ? [process.argv[3]] : ['verano', 'invierno']) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  await context.addInitScript((s) => localStorage.setItem('lahiguera-ajustes', `{"welcomed":true,"weather":"despejado","sound":false,"season":"${s}"}`), season);
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(m.text().slice(0, 300)); } });
  page.on('pageerror', (e) => { problems++; console.log(e.message); });
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  await page.$eval('#time', (b) => b.click());
  const shot = async (name) => { await page.waitForTimeout(3500); await page.screenshot({ path: `out/vida-${season}-${name}.png`, timeout: 180_000 }); };
  // Mirando hacia arriba desde la salida.
  await page.evaluate(() => { const w = window.walker, s = w.town.spawn(); w.goTo(s[0], s[1], s[2], 0.45); });
  await shot('cielo');
  // Delante de un gato, a 5 m.
  console.log(season, 'coches', await page.evaluate(() => window.life.carCount), 'gatos', await page.evaluate(() => window.life.cats.length));
  await page.evaluate(() => {
    const w = window.walker;
    for (const c of window.life.cats)
      for (let a = 0; a < 6.28; a += 0.4) {
        const e = c.e + Math.sin(a) * 4.5, n = c.n - Math.cos(a) * 4.5;
        if ([0.25, 0.5, 0.75, 1].every((k) => !w.town.blocked(c.e + (e - c.e) * k, c.n + (n - c.n) * k, 0.3))) return w.goTo(e, n, a, -0.2);
      }
  });
  await shot('gato');
  // Junto a un coche aparcado, y después mirando los tejados.
  await page.evaluate(() => {
    const w = window.walker, m = window.life.group.children[0].children[0], e = m.instanceMatrix.array[12], n = -m.instanceMatrix.array[14];
    for (let a = 0; a < 6.28; a += 0.3) {
      const x = e + Math.sin(a) * 4.5, y = n - Math.cos(a) * 4.5;
      if (!w.town.blocked(x, y, 0.4)) return w.goTo(x, y, a, -0.15);
    }
  });
  await shot('coche');
  await page.evaluate(() => { window.walker.pitch = 0.3; });
  await shot('tejados');
  await context.close();
}
await browser.close();
console.log(`errores y avisos: ${problems}`);
