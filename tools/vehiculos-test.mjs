// Subir a cada vehículo, conducir, torcer y bajar. Solo en desarrollo. Uso: node vehiculos-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let problems = 0;
const fail = (t) => { problems++; console.log('FALLO', t); };
async function open(profile) {
  const context = await browser.newContext(profile);
  await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"weather":"despejado"}'));
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(m.text().slice(0, 300)); } });
  page.on('pageerror', (e) => { problems++; console.log(e.message); });
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  await page.$eval('#time', (b) => b.click());
  return page;
}
const page = await open({ viewport: { width: 1100, height: 700 } });
const state = () => page.evaluate(() => { const w = window.walker; return { e: w.e, n: w.n, h: w.heading, v: w.speed, ride: w.ride }; });
const shot = async (n) => { await page.screenshot({ path: `out/veh-${n}.png`, timeout: 180_000 }); };
const part = Number(process.argv[3] ?? 0); // 1, 2 o 3: un vehículo; 4: la vuelta larga; 5: el móvil; sin él, todo
for (const id of ['bici', 'variant', 'santana'].filter((_, i) => !part || part === i + 1)) {
  await page.evaluate(() => { const w = window.walker, s = w.town.spawn(); w.mount(null); w.goTo(s[0], s[1], s[2]); });
  await page.click('#ridebtn', { timeout: 180_000 });
  await page.click(`[data-ride="${id}"]`, { timeout: 180_000 });
  await page.waitForTimeout(3000);
  const a = await state();
  if (a.ride !== id) fail(`${id}: no sube`);
  await shot(`${id}-quieto`);
  // Se conduce con la simulación a paso fijo: sin GPU los fps son muy bajos.
  const run = (keys, secs) => page.evaluate(([k, s]) => { const w = window.walker; w.keys.clear(); k.forEach((x) => w.keys.add(x)); for (let i = 0; i < s * 60; i++) w.update(1 / 60); w.keys.clear(); }, [keys, secs]);
  await run(['KeyW'], 4);
  const b = await state();
  console.log(id, 'avanza', Math.hypot(b.e - a.e, b.n - a.n).toFixed(1), 'm a', b.v.toFixed(1), 'm/s');
  if (Math.hypot(b.e - a.e, b.n - a.n) < 8) fail(`${id}: avanza poco`);
  await run(['KeyW', 'KeyD'], 0.6);
  const c = await state();
  console.log(id, 'gira', (c.h - b.h).toFixed(2), 'rad');
  await run(['KeyS'], 5);
  const d = await state();
  console.log(id, 'tras frenar y seguir atrás:', d.v.toFixed(1), 'm/s');
  if (id !== 'santana' && d.v !== 0) fail(`${id}: no debe ir marcha atrás`);
  if (id === 'santana' && d.v >= 0) console.log(id, '(contra una pared)');
  if (id !== 'santana') {
    // Contra una pared, sin marcha atrás: girando tiene que poder salir.
    await run(['KeyW'], 12);
    const p0 = await state();
    await run(['KeyW', 'KeyD'], 10);
    const p1 = await state();
    await run(['KeyW'], 2);
    const p2 = await state();
    const moved = Math.max(Math.hypot(p1.e - p0.e, p1.n - p0.n), Math.hypot(p2.e - p0.e, p2.n - p0.n));
    console.log(id, 'sale de la pared:', moved.toFixed(1), 'm, giro', (p1.h - p0.h).toFixed(1), 'rad');
    if (moved < 2) fail(`${id}: se queda atascado`);
  }
  await run([], 0.1);
  await page.evaluate(() => { window.walker.pitch = -0.6; });
  await page.waitForTimeout(2500);
  await shot(`${id}-abajo`);
  await page.keyboard.press('KeyT');
  await page.evaluate(() => { const w = window.walker, s = w.town.spawn(); w.goTo(s[0], s[1], s[2], -0.2); w.yaw += 0.7; w.update(0.02); });
  await page.waitForTimeout(3000);
  await shot(`${id}-tercera`);
  await page.keyboard.press('KeyT');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(500);
  if ((await state()).ride) fail(`${id}: no baja`);
}
if (!part || part === 4) {
// Vuelta larga con el todoterreno girando: no debe acabar dentro de una casa.
const stuck = await page.evaluate(() => {
  const w = window.walker;
  let inside = 0;
  for (const id of ['bici', 'variant', 'santana']) {
    const s = w.town.spawn(); w.mount(null); w.goTo(s[0], s[1], s[2]); w.mount(id);
    for (let i = 0; i < 6000; i++) {
      w.keys.clear(); w.keys.add(Math.floor(i / 400) % 5 === 4 ? 'KeyS' : 'KeyW');
      if (i % 300 < 90) w.keys.add(i % 600 < 300 ? 'KeyD' : 'KeyA');
      w.update(1 / 60);
      if (w.town.blocked(w.e, w.n, 0.2)) inside++;
    }
    w.keys.clear();
  }
  return inside;
});
console.log('fotogramas dentro de una pared:', stuck);
if (stuck) fail('atraviesa paredes');
}
if (!part || part === 5) {
await page.close(); // sin GPU, dos páginas a la vez no avanzan
const phone = await open({ ...devices['Pixel 7'], viewport: { width: 412, height: 915 } });
await phone.tap('#ridebtn', { timeout: 180_000 });
await phone.tap('[data-ride="variant"]', { timeout: 180_000 });
await phone.waitForTimeout(3000);
await phone.screenshot({ path: 'out/veh-movil.png', timeout: 180_000 });
}
await browser.close();
console.log(`errores, avisos y fallos: ${problems}`);
