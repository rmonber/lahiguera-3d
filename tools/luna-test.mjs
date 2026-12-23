// Sol y Luna desde campo abierto, con la fecha fijada en un cuarto creciente. Uso: node luna-test.mjs http://ip:8130
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
await context.clock.setFixedTime(new Date('2027-01-15T12:00:00Z'));
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"weather":"despejado"}'));
const page = await context.newPage();
page.on('pageerror', (e) => console.log(e.message));
await page.goto(url);
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
const click = () => page.$eval('#time', (b) => b.click());
for (const [name, what, hour, clicks] of [['sol', 'sun', 11, 1], ['luna', 'moon', 22, 2]]) {
  for (let i = 0; i < clicks; i++) await click();
  const p = await page.evaluate(async ({ what, hour }) => {
    const a = await import('/src/lib/sun.ts');
    const d = new Date();
    d.setUTCHours(hour, 0, 0, 0);
    const p = a[what](d);
    window.walker.goTo(450, 450, -p.az + 0.12, Math.max(0.05, Math.min(1.3, p.alt - 0.08)));
    return { alt: +(p.alt * 57.3).toFixed(1), iluminada: p.lit };
  }, { what, hour });
  await page.waitForTimeout(3000);
  console.log(name, JSON.stringify(p));
  await page.screenshot({ path: `out/cielo-${name}.png`, timeout: 180_000 });
}
await browser.close();
