// Sitios de OSM: consola limpia, buscador con sitios y capturas. Uso: node sitios-test.mjs http://web:4321 [1a|1b|2|3] (sin parte, todo)
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const part = process.argv[3], now = (n) => !part || part === n;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1200, height: 750 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":1}'));
const page = await context.newPage();
let problems = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) { problems++; console.log(m.type(), m.text().slice(0, 300)); } });
page.on('pageerror', (e) => { problems++; console.log('pageerror', e.message); });
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
const shot = async (name) => { await page.waitForTimeout(3500); await page.screenshot({ path: `out/sitios-${name}.png`, timeout: 180_000 }); };

await page.$eval('#streets', (b) => b.click());
const names = await page.$$eval('#list button', (bs) => bs.map((b) => b.textContent).filter((t) => t.startsWith('📍')));
console.log(`sitios en el buscador: ${names.length}`, names.join(' | '));
await shot('buscador');
await page.$eval('#streetdlg form button', (b) => b.click());

const visits = ['Ayuntamiento', 'Farmacia', 'Caja Rural', 'Iglesia Nueva', 'Pablo Iglesias', 'Colegio', 'Piscina'];
for (const part of visits.filter((_, i) => now(i < 4 ? '1a' : '1b'))) {
  await page.$eval('#streets', (b) => b.click());
  const found = await page.$$eval('#list button', (bs, part) => { const b = bs.find((x) => x.textContent.startsWith('📍') && x.textContent.includes(part)); b?.click(); return !!b; }, part);
  if (!found) { problems++; console.log('falta', part); await page.$eval('#streetdlg form button', (b) => b.click()); continue; }
  await shot(part.toLowerCase().replace(/ /g, '-'));
}
// Desde el aire, encima de cada tipo de superficie (la cámara aérea mira hacia delante).
if (now('2')) for (const kind of ['pitch', 'swimming_pool', 'playground', 'park']) {
  await page.evaluate((kind) => {
    const p = window.town.places.find((x) => x.k === kind && x.xy.length >= 6);
    const n = p.xy.length / 2;
    let e = 0, m = 0;
    for (let i = 0; i < n; i++) { e += p.xy[i * 2] / n; m += p.xy[i * 2 + 1] / n; }
    window.walker.goTo(e, m - 45, 0, -0.75);
    window.walker.aerial = true;
  }, kind);
  await shot(`aerea-${kind}`);
}
// A pie: pista, columpios, bancos y fuente, desde unos metros al sur.
if (now('3')) for (const [kind, back] of [['pitch', 20], ['playground', 12], ['bench', 5], ['drinking_water', 4]]) {
  await page.evaluate(([kind, back]) => {
    const p = window.town.places.find((x) => x.k === kind);
    const n = p.xy.length / 2;
    let e = 0, m = 0;
    for (let i = 0; i < n; i++) { e += p.xy[i * 2] / n; m += p.xy[i * 2 + 1] / n; }
    window.walker.goTo(e, m - back, 0, -0.15);
  }, [kind, back]);
  await shot(`pie-${kind}`);
}
await page.$eval('#mapbtn', (b) => b.click());
await shot('mapa');
await browser.close();
console.log(`errores y avisos en consola: ${problems}`);
