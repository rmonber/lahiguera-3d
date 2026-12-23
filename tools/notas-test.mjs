// Prueba las notas en el servidor de desarrollo (deja una nota de prueba). Uso: node notas-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// La presentación de la primera visita taparía la web en las pruebas.
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
const newContext = async (o) => { const c = await browser.newContext(o); await c.addInitScript(skipIntro); return c; };
let problems = 0;
for (const [name, profile] of Object.entries({ pc: { viewport: { width: 1280, height: 800 } }, movil: devices['Pixel 7'] })) {
  const page = await (await newContext(profile)).newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(name, m.text().slice(0, 200)); } });
  page.on('pageerror', (e) => { problems++; console.log(name, e.message); });
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  await page.getByRole('button', { name: 'Nota (N)' }).waitFor();
  await page.$eval('#time', (b) => b.click());
  await page.evaluate(() => { window.walker.yaw += 0.9; });
  await page.waitForTimeout(3000);
  if (name === 'pc') await page.keyboard.press('n');
  else await page.getByRole('button', { name: 'Nota (N)' }).click();
  await page.locator('dialog[open]').waitFor({ timeout: 60_000 });
  const before = await page.evaluate(() => [window.walker.e, window.walker.n, window.walker.aerial]);
  await page.locator('dialog textarea').pressSequentially(`PRUEBA ${name}: wasd vn`, { timeout: 300_000 });
  const after = await page.evaluate(() => [window.walker.e, window.walker.n, window.walker.aerial]);
  console.log(name, 'escribir no mueve:', JSON.stringify(before) === JSON.stringify(after), '|', await page.textContent('#nota-donde'));
  await page.screenshot({ path: `out/${name}-nota.png`, timeout: 180_000 });
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.locator('dialog[open]').waitFor({ state: 'detached', timeout: 60_000 });
}
await browser.close();
console.log(`errores y avisos en consola: ${problems}`);
