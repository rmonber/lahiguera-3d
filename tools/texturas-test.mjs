// Capturas de texturas y épocas, con el pueblo a mediodía. Uso: node texturas-test.mjs http://ip:8130 [pc|movil] [prefijo]
// Vale también contra producción, para comparar el antes y el después.
import { chromium, devices } from 'playwright';
const [url = 'http://web:4321', kind = 'pc', prefix = 'tex'] = process.argv.slice(2);
const VIEWS = JSON.parse(process.env.VIEWS ?? 'null') ?? {
  casco: null, // punto de salida
};
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext(kind === 'pc' ? { viewport: { width: 1100, height: 700 } } : devices['Pixel 7']);
await context.addInitScript((h) => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"weather":"despejado","sound":false,"hour":HOUR}'.replace('HOUR', h)), process.env.HOUR ?? '1'); // 1 mediodía, 2 atardecer, 3 noche
let problems = 0;
for (const [name, p] of Object.entries(VIEWS)) {
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(m.text().slice(0, 600)); } });
  page.on('pageerror', (e) => { problems++; console.log(e.message); });
  await page.goto(`${url}/${p ? `?p=${p}` : ''}`);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 60_000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `out/${prefix}-${kind}-${name}.png`, timeout: 60_000 });
  await page.close();
}
await browser.close();
console.log(`${kind}: errores y avisos: ${problems}`);
process.exit(problems ? 1 : 0);
