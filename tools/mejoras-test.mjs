// Prueba mapa, buscador de calles, enlace compartido y aspecto de noche. Uso: node mejoras-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// La presentación de la primera visita taparía la web en las pruebas.
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
const newContext = async (o) => { const c = await browser.newContext(o); await c.addInitScript(skipIntro); return c; };
let problems = 0;
const at = (p) => p.evaluate(() => document.getElementById('street').textContent);
const only = process.argv[3]; // pc o movil
const pos = (p) => p.evaluate(() => [window.walker.e, window.walker.n].map((v) => Math.round(v)).join(' ')).catch(() => '?');
for (const [name, profile] of Object.entries({ pc: { viewport: { width: 1280, height: 800 } }, movil: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } } })) {
  if (only && name !== only) continue;
  const context = await browser.newContext({ ...profile, permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript(skipIntro);
  const page = await context.newPage();
  const watch = (p) => {
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(name, m.text().slice(0, 200)); } });
    p.on('pageerror', (e) => { problems++; console.log(name, 'pageerror', e.message); });
  };
  const load = async (p, u) => { await p.goto(u); await p.waitForSelector('#loading', { state: 'detached', timeout: 180_000 }); };
  const shot = async (p, n) => { await p.waitForTimeout(3000); await p.screenshot({ path: `out/${name}-${n}.png`, timeout: 180_000 }); };
  watch(page);
  let prompted = '';
  page.on('dialog', (d) => { prompted = d.defaultValue(); d.accept(); }); // sin HTTPS sale un prompt
  await load(page, url);
  await page.click('#time', { timeout: 180_000 });
  await page.click('#streets', { timeout: 180_000 });
  await page.fill('#q', 'iglesia', { timeout: 180_000 });
  if (!(await page.locator('#list button').count())) await page.fill('#q', 'a', { timeout: 180_000 });
  await shot(page, 'buscador');
  const chosen = await page.locator('#list button').first().textContent();
  await page.locator('#list button').first().click({ timeout: 180_000 });
  await page.waitForTimeout(2000);
  console.log(name, 'buscada:', chosen, '| ahora en:', await at(page));
  await shot(page, 'calle');
  await page.click('#mapbtn', { timeout: 180_000 });
  await shot(page, 'mapa');
  for (let i = 0; i < 4; i++) await page.click('#zoomin', { timeout: 180_000 });
  await shot(page, 'mapa-zoom');
  const box = await page.locator('#bigmap').boundingBox();
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 140, { steps: 4 });
  await page.mouse.up();
  if (!(await page.locator('dialog[open]').count())) { problems++; console.log(name, 'arrastrar cierra el mapa'); }
  await page.click('#bigmap', { position: { x: 150, y: 150 }, timeout: 180_000 });
  if (await page.locator('dialog[open]').count()) { problems++; console.log(name, 'el mapa no se cierra'); }
  await page.click('#share', { timeout: 180_000 });
  if (name === 'pc') {
    const link = prompted || (await page.evaluate(() => navigator.clipboard.readText()));
    console.log(name, 'enlace:', link);
    const other = await context.newPage();
    watch(other);
    await load(other, link);
    await other.waitForTimeout(2000);
    console.log(name, 'compartido:', await pos(page), '->', await pos(other));
    await other.close();
  }
  // Vista aérea de día
  await page.$eval('#aerial', (b) => b.click());
  await shot(page, 'dia-aerea');
  // De noche
  const night = await context.newPage();
  watch(night);
  await night.clock.setFixedTime(new Date('2026-12-23T22:00:00Z'));
  await load(night, url);
  await shot(night, 'noche');
  await night.$eval('#aerial', (b) => b.click());
  await shot(night, 'noche-aerea');
  await context.close();
}
await browser.close();
console.log(`errores y avisos en consola: ${problems}`);
