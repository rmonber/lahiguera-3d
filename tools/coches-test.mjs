// Paso libre junto a cada coche aparcado, y capturas de calles estrechas. Solo en desarrollo.
// Uso: node coches-test.mjs http://ip:8130 [sin-fotos]. Capturas out/co-*.png
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 900, height: 650 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":1}'));
const page = await context.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(process.argv[2] ?? 'http://web:4321');
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
const cars = await page.evaluate(() => {
  const t = window.town, out = [];
  for (const im of window.life.group.children[0].children)
    for (let k = 0; k < im.count; k++) {
      const m = im.instanceMatrix.array.slice(k * 16, k * 16 + 16), e = m[12], n = -m[14], l = Math.hypot(m[0], m[2]), x = m[0] / l, y = -m[2] / l;
      const free = (s) => Math.min(...[-1.9, 0, 1.9].map((f) => { // de un costado a lo primero que estorbe
        let d = 0.15;
        while (d < 9 && !t.blocked(e - y * f + x * s * (0.82 + d), n + x * f + y * s * (0.82 + d), 0.05)) d += 0.1;
        return d;
      }));
      out.push({ e: Math.round(e), n: Math.round(n), paso: +Math.max(free(1), free(-1)).toFixed(1), calle: t.streetAt?.(e, n) ?? '' });
    }
  return out;
});
cars.sort((a, b) => a.paso - b.paso);
console.log(`${cars.length} coches; con menos de 2,5 m de paso: ${cars.filter((c) => c.paso < 2.5).length}; menos de 3,3 m: ${cars.filter((c) => c.paso < 3.3).length}; mínimo ${cars[0].paso} m`);
if (process.argv[3] !== 'sin-fotos')
  for (const [name, f, to] of [['cajal', [-205, -92], [-160, -84]], ['blas', [-260, -13.4], [-290, -36]]]) {
    await page.evaluate(([f, to]) => window.walker.goTo(f[0], f[1], Math.atan2(-(to[0] - f[0]), to[1] - f[1]), 0), [f, to]);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `out/co-${name}.png`, timeout: 120_000 });
  }
await browser.close();
