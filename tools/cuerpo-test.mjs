// Capturas del cuerpo en primera persona. Solo en desarrollo. Uso: node cuerpo-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// La presentación de la primera visita taparía la web en las pruebas.
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
const newContext = async (o) => { const c = await browser.newContext(o); await c.addInitScript(skipIntro); return c; };
const page = await (await newContext({ viewport: { width: 900, height: 700 } })).newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(url);
await page.waitForFunction(() => window.walker, null, { timeout: 180_000 });
await page.$eval('#time', (b) => b.click());
for (const [name, pitch, key, r] of [['quieto-abajo', -1.35], ['andando-abajo', -1.0, 'KeyW'], ['corriendo-frente', -0.3, 'KeyW', true]]) {
  await page.evaluate(([p, k, r]) => {
    const w = window.walker; w.keys.clear(); w.pitch = p;
    if (k) w.keys.add(k);
    if (r) w.keys.add('ShiftLeft');
  }, [pitch, key, r]);
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `out/cuerpo-${name}.png`, timeout: 180_000 });
  if (r) await page.screenshot({ path: `out/cuerpo-${name}-2.png`, timeout: 180_000 });
}
await browser.close();
console.log('ok');
