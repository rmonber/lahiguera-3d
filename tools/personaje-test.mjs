// Vestuario y aspecto del personaje. Uso: node personaje-test.mjs http://ip:8130 pc|movil
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const only = process.argv[3];
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// La presentación de la primera visita taparía la web en las pruebas.
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
const newContext = async (o) => { const c = await browser.newContext(o); await c.addInitScript(skipIntro); return c; };
let problems = 0;
for (const [name, profile] of Object.entries({ pc: { viewport: { width: 1100, height: 700 } }, movil: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } } })) {
  if (only && only !== name) continue;
  const page = await (await newContext(profile)).newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(name, m.text().slice(0, 200)); } });
  page.on('pageerror', (e) => { problems++; console.log(name, e.message); });
  const shot = async (n) => { await page.waitForTimeout(3500); await page.screenshot({ path: `out/${name}-${n}.png`, timeout: 180_000 }); };
  const click = (s) => page.$eval(s, (b) => b.click());
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  await click('#time');
  await click('#menubtn');
  await click('#dressbtn');
  await shot('vestuario');
  await page.fill('#pname', 'Vecino de prueba', { timeout: 180_000 });
  await page.click('#pstyle ~ .drop', { timeout: 180_000 });
  await page.click('#pstyle ~ .options [value="gorra"]', { timeout: 180_000 });
  await click('[data-colors="shirt"] button:nth-child(2)');
  await shot('vestuario-cambiado');
  await click('#wardrobe form button');
  await click('#view3');
  await shot('espalda');
  await click('#view3');
  await page.evaluate(() => { window.walker.pitch = -1.25; });
  await shot('abajo');
  await page.evaluate(() => { const w = window.walker; w.pitch = -0.9; w.keys.add('KeyW'); });
  await shot('andando');
  await page.context().close();
}
await browser.close();
console.log(`errores y avisos: ${problems}`);
