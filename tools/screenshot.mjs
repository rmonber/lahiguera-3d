// Capturas y consola del visor. Uso: node screenshot.mjs http://web:4321  (deja PNG en out/)
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// La presentación de la primera visita taparía la web en las pruebas.
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
const newContext = async (o) => { const c = await browser.newContext(o); await c.addInitScript(skipIntro); return c; };
const profiles = {
  pc: { viewport: { width: 1440, height: 900 } },
  movil: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } },
};
let problems = 0;
for (const [name, profile] of Object.entries(profiles)) {
  const page = await (await newContext(profile)).newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall due to ReadPixels')) { problems++; console.log(name, m.type(), m.text().slice(0, 300)); } });
  page.on('pageerror', (e) => { problems++; console.log(name, 'pageerror', e.message); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  await page.$eval('#time', (b) => b.click()); // mediodía: capturas comparables a cualquier hora
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `out/${name}-calle.png`, timeout: 180_000 });
  await page.$eval('#aerial', (b) => b.click());
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `out/${name}-aerea.png`, timeout: 180_000 });
}
await browser.close();
console.log(`errores y avisos en consola: ${problems}`);
