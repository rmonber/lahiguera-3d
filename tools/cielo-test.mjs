// Cielo y meteorología (contra el entorno de desarrollo). Uso: node cielo-test.mjs http://ip:8130 [astros|tiempo1|tiempo2] (sin nada, todo)
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321', part = process.argv[3];
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let problems = 0;
const check = (ok, text) => { console.log(ok ? 'ok ' : 'MAL', text); if (!ok) problems++; };
const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
await context.addInitScript(() => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); });
const page = await context.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(m.text().slice(0, 300)); } });
page.on('pageerror', (e) => { problems++; console.log(e.message); });
const click = (s) => page.$eval(s, (b) => b.click());
const shot = async (n) => { await page.waitForTimeout(3000); await page.screenshot({ path: `out/cielo-${n}.png`, timeout: 180_000 }); };
await page.goto(url);
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
await page.waitForTimeout(5000);
const label = await page.textContent('#weather');
check(/°C/.test(label), `tiempo real: ${label}`);
await page.evaluate(() => { window.walker.pitch = 0.35; });
await shot('1-ahora');
/** Mira hacia donde esté el Sol o la Luna en la hora del modo elegido. */
const lookAt = (what) => page.evaluate(async ({ what }) => {
  const a = await import('/src/lib/sun.ts');
  const d = new Date();
  if (what === 'moon') d.setUTCHours(22, 0, 0, 0); else d.setUTCHours(11, 0, 0, 0);
  const p = a[what](d);
  window.walker.yaw = -p.az;
  window.walker.pitch = Math.max(0.1, Math.min(1.3, p.alt));
  return { alt: p.alt, lit: p.lit };
}, { what });
if (!part || part === 'astros') {
await click('#time');
await lookAt('sun');
await shot('2-sol');
await click('#time');
await page.evaluate(() => { window.walker.pitch = 0.2; window.walker.yaw = 2.1; });
await shot('3-atardecer');
await click('#time');
const m = await lookAt('moon');
console.log('Luna a las 22 UTC:', JSON.stringify(m));
await shot('4-luna');
await page.evaluate(() => { window.walker.yaw = 0; window.walker.pitch = 0.7; });
await shot('5-estrellas');
await click('#time'); // vuelve a la hora real
}
await click('#time'); // mediodía
const skies = [['6-nubes', 'nubes'], ['7-tormenta', 'tormenta'], ['8-nieve', 'nieve'], ['9-niebla', 'niebla']];
for (const [n, w] of part === 'astros' ? [] : part === 'tiempo1' ? skies.slice(0, 2) : part === 'tiempo2' ? skies.slice(2) : skies) {
  await click('#menubtn');
  await click('#menu select[data-pref="weather"] ~ .drop');
  await click(`#menu select[data-pref="weather"] ~ .options [value="${w}"]`);
  check(await page.$eval('#menu select[data-pref="weather"]', (x) => x.value) === w, `tiempo elegido: ${w}`);
  await click('#menu form button');
  await page.evaluate(() => { window.walker.yaw = window.walker.town.spawn()[2]; window.walker.pitch = 0.2; });
  await shot(n);
}
await browser.close();
console.log(`fallos, errores y avisos: ${problems}`);
