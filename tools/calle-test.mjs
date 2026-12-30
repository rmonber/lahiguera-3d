// Capturas a pie de calle y cifras de dibujo. Solo en desarrollo. Uso: node calle-test.mjs http://ip:8130 [1/2]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number); // «1/2» y «2/2» reparten las capturas
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"weather":"despejado","sound":false}'));
const page = await context.newPage();
let problems = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(m.text().slice(0, 300)); } });
page.on('pageerror', (e) => { problems++; console.log(e.message); });
await page.goto(url);
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
await page.$eval('#time', (b) => b.click()); // mediodía
const spawn = await page.evaluate(() => window.walker.town.spawn());
const views = [['frente', 0, 0], ['lado', 1.2, 0.1], ['otro', -1.3, 0.05], ['atras', Math.PI, 0.1]];
for (const [name, turn, pitch] of views.filter((_, i) => i % parts === part - 1)) {
  await page.evaluate(([s, t, p]) => window.walker.goTo(s[0], s[1], s[2] + t, p), [spawn, turn, pitch]);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `out/calle-${name}.png`, timeout: 180_000 });
}
console.log(await page.evaluate(() => { const r = window.renderer.info.render; return `${r.calls} llamadas, ${Math.round(r.triangles / 1000)} mil triángulos`; }));
await browser.close();
console.log(`errores y avisos: ${problems}`);
