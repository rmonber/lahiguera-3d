// Portales: búsqueda por calle y número, consola limpia y capturas. Uso: node portales-test.mjs http://web:4321 [1/2]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number); // «1/2» y «2/2» reparten las capturas para lanzarlas a la vez
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1000, height: 640 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":1}'));
const page = await context.newPage();
let problems = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) { problems++; console.log(m.type(), m.text().slice(0, 300)); } });
page.on('pageerror', (e) => { problems++; console.log('pageerror', e.message); });
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
const asks = ['ramon y cajal 12', 'blas infante 2', 'manuel de falla 7', 'ancha 5', 'canalejas, 20', 'gran via 3'];
for (const [i, ask] of asks.entries()) {
  if (i % parts !== part - 1) continue;
  await page.$eval('#streets', (b) => b.click());
  await page.fill('#q', ask);
  const found = await page.$$eval('#list button', (bs) => bs.map((b) => b.textContent));
  console.log(ask, '->', found.slice(0, 3).join(' | '));
  if (i === 0) await page.screenshot({ path: 'out/portales-buscador.png', timeout: 180_000 });
  if (!found[0]?.startsWith('🚪')) { problems++; await page.$eval('#streetdlg form button', (b) => b.click()); continue; }
  await page.$eval('#list button', (b) => b.click());
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `out/portales-${i + 1}.png`, timeout: 180_000 });
}
await browser.close();
console.log(`errores y avisos en consola o búsquedas sin portal: ${problems}`);
