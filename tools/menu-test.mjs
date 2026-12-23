// Cruceta, tercera persona y menú. Uso: node menu-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// La presentación de la primera visita taparía la web en las pruebas.
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
const newContext = async (o) => { const c = await browser.newContext(o); await c.addInitScript(skipIntro); return c; };
let problems = 0;
const check = (ok, text) => { console.log(ok ? 'ok ' : 'MAL', text); if (!ok) problems++; };
for (const [name, profile] of Object.entries({ pc: { viewport: { width: 1000, height: 700 } }, movil: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } } })) {
  const page = await (await newContext(profile)).newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(name, m.text().slice(0, 200)); } });
  page.on('pageerror', (e) => { problems++; console.log(name, e.message); });
  const shot = async (n) => { await page.waitForTimeout(3000); await page.screenshot({ path: `out/${name}-${n}.png`, timeout: 180_000 }); };
  const click = (s) => page.$eval(s, (b) => b.click());
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  await click('#time');
  await page.waitForTimeout(3000);
  check(await page.isVisible('#cross'), `${name}: cruceta en primera persona`);
  await shot('primera');
  await click('#view3');
  await page.waitForTimeout(3000);
  check(await page.isHidden('#cross'), `${name}: sin cruceta en tercera`);
  await shot('tercera');
  if (name === 'pc') await page.keyboard.press('Escape');
  else await click('#menubtn');
  check(await page.locator('#menu[open]').count() === 1, `${name}: se abre el menú`);
  check(await page.isChecked('[data-pref="third"]'), `${name}: el menú refleja la tercera persona`);
  await shot('menu');
  await page.$eval('[data-pref="third"]', (el) => el.click());
  if (name === 'pc') await page.keyboard.press('Escape');
  else await click('#menu form button');
  await page.waitForTimeout(2000);
  check(await page.locator('#menu[open]').count() === 0, `${name}: se cierra el menú`);
  check(await page.isVisible('#cross'), `${name}: vuelve a primera persona`);
  await click('#view3');
  await page.reload();
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  check((await page.textContent('#view3')) === '1ª persona', `${name}: el ajuste se recuerda al recargar`);
  await page.context().close();
}
await browser.close();
console.log(`fallos, errores y avisos: ${problems}`);
