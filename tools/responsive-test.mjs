// Pantallas de PC, móvil y tablet en las dos orientaciones: capturas, botones que se pisan o se salen y paneles
// que no caben. Uso: node responsive-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let problems = 0;
const fail = (t) => { problems++; console.log('MAL', t); };
const touch = { ...devices['Pixel 7'], deviceScaleFactor: 1 };
const sizes = {
  'pc-1920': { viewport: { width: 1920, height: 1080 } },
  'pc-1366': { viewport: { width: 1366, height: 650 } },
  'movil-v': { ...touch, viewport: { width: 412, height: 915 } },
  'movil-h': { ...touch, viewport: { width: 915, height: 412 } },
  'peque-v': { ...touch, viewport: { width: 360, height: 640 } },
  'peque-h': { ...touch, viewport: { width: 640, height: 360 } },
  'tablet-v': { ...touch, viewport: { width: 800, height: 1280 } },
  'tablet-h': { ...touch, viewport: { width: 1280, height: 800 } },
};
const [names, half] = (process.argv[3] ?? '').split('/'); // «pc-1920/1» y «/2»: media prueba cada una
const only = names ? names.split(',') : null;
for (const [name, profile] of Object.entries(sizes)) {
  if (only && !only.includes(name)) continue;
  const context = await browser.newContext(profile);
  await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"weather":"despejado","quality":"baja","shadows":false}'));
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(name, m.text().slice(0, 200)); } });
  page.on('pageerror', (e) => { problems++; console.log(name, e.message); });
  const t = { timeout: 180_000 };
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'detached', ...t });
  const click = (s) => page.$eval(s, (b) => b.click());
  const state = async (s) => {
    await page.waitForTimeout(1500);
    const bad = await page.evaluate(() => {
      const out = [], W = innerWidth, H = innerHeight;
      const dlg = document.querySelector('dialog[open]');
      const boxes = (dlg ? [dlg] : ['nav button', '#jump', '#mapbtn', '#street', '#help', '#weather', 'footer small', '#photobar button']
        .flatMap((q) => [...document.querySelectorAll(q)]))
        // La nota de desarrollo no sale en la web publicada.
        .filter((el) => el.checkVisibility() && el.textContent !== 'Nota (N)')
        .map((el) => ({ id: el.id || el.tagName + ' ' + el.textContent.trim().slice(0, 14), r: el.getBoundingClientRect() }));
      for (const [i, a] of boxes.entries()) {
        if (a.r.left < -1 || a.r.top < -1 || a.r.right > W + 1 || a.r.bottom > H + 1) out.push(`se sale: ${a.id}`);
        for (const b of boxes.slice(i + 1))
          if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) out.push(`se pisan: ${a.id} / ${b.id}`);
      }
      // Dentro de un panel abierto, lo que se desplaza tiene que dejar ver algo de contenido.
      for (const el of dlg?.querySelectorAll('.panel, #list') ?? []) if (el.clientHeight < 140) out.push(`panel de ${el.clientHeight}px`);
      return out;
    });
    for (const b of bad) fail(`${name} ${s}: ${b}`);
    await page.screenshot({ path: `out/r-${name}-${s}.png`, ...t });
  };
  const close = () => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  if (half !== '2') {
  await state('juego');
  await click('#menubtn'); await state('menu'); await close();
  await click('#ridebtn'); await state('vehiculos'); await click('[data-ride="variant"]'); await state('moto'); await click('#ridebtn');
  await click('#dressbtn'); await state('personaje'); await close();
  }
  if (half !== '1') {
  await click('#introbtn'); await state('presentacion'); await close();
  await click('#mapbtn'); await state('mapa'); await close();
  await click('#streets'); await state('calles'); await close();
  await click('#photobtn'); await state('foto');
  }
  await context.close();
}
await browser.close();
console.log(`fallos, errores y avisos: ${problems}`);
