// Descarga y coste de dibujo del visor de producción. Uso: node medir.mjs http://ip:8131
// No mide fps: sin GPU no sirve.
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:80';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// La presentación de la primera visita taparía la web en las pruebas.
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
const newContext = async (o) => { const c = await browser.newContext(o); await c.addInitScript(skipIntro); return c; };
const profiles = {
  pc: { viewport: { width: 1440, height: 900 } },
  movil: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } },
};
for (const [name, profile] of Object.entries(profiles)) {
  const page = await (await newContext(profile)).newPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  const files = new Map();
  cdp.on('Network.responseReceived', (e) => files.set(e.requestId, { url: new URL(e.response.url).pathname }));
  cdp.on('Network.loadingFinished', (e) => { const f = files.get(e.requestId); if (f) f.bytes = e.encodedDataLength; });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) console.log(name, m.type(), m.text()); });
  page.on('pageerror', (e) => console.log(name, 'pageerror', e.message));
  await page.goto(`${url}/?fps`, { waitUntil: 'load' });
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  const stats = async () => {
    await page.waitForTimeout(8000);
    return page.textContent('#stats');
  };
  console.log(name, 'a pie:', (await stats()).replace(/^.*?ms · /, ''));
  await page.$eval('#aerial', (b) => b.click());
  console.log(name, 'aérea:', (await stats()).replace(/^.*?ms · /, ''));
  let total = 0;
  for (const f of files.values()) { total += f.bytes ?? 0; console.log(name, f.url, `${((f.bytes ?? 0) / 1024).toFixed(1)} KB`); }
  console.log(name, 'TOTAL', `${(total / 1024).toFixed(1)} KB`);
}
await browser.close();
