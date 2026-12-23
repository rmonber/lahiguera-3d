// Primera visita y texto del botón de vista aérea. Uso: node intro-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let problems = 0;
const check = (ok, text) => { console.log(ok ? 'ok ' : 'MAL', text); if (!ok) problems++; };
for (const [name, profile] of Object.entries({ pc: { viewport: { width: 1100, height: 700 } }, movil: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } } })) {
  const page = await (await browser.newContext(profile)).newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(name, m.text().slice(0, 200)); } });
  page.on('pageerror', (e) => { problems++; console.log(name, e.message); });
  const click = (s) => page.$eval(s, (b) => b.click());
  const open = (s) => page.locator(`${s}[open]`).count();
  const load = async () => { await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 }); await page.waitForTimeout(2500); };
  await page.goto(url);
  await load();
  check(await open('#intro') === 1, `${name}: la primera visita muestra la presentación`);
  await page.screenshot({ path: `out/${name}-intro.png`, timeout: 180_000 });
  await click('#introgo');
  check(await open('#wardrobe') === 1 && (await page.textContent('#wdone')) === '¡A jugar!', `${name}: después, el personaje`);
  await click('#wdone');
  await page.waitForTimeout(2000);
  check(await page.locator('dialog[open]').count() === 0, `${name}: a jugar`);
  await click('#aerial');
  await page.waitForTimeout(2000);
  check((await page.textContent('#aerial')) === 'Volver a pie', `${name}: el botón dice «Volver a pie» desde el aire`);
  await click('#aerial');
  await page.waitForTimeout(2000);
  check((await page.textContent('#aerial')) === 'Vista aérea', `${name}: y «Vista aérea» a pie`);
  await page.reload();
  await load();
  check(await open('#intro') === 0, `${name}: la segunda visita ya no la muestra`);
  await page.context().close();
}
await browser.close();
console.log(`fallos, errores y avisos: ${problems}`);
