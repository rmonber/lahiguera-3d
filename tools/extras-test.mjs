// Botones en móvil y PC, modo foto y sonido (contra el entorno de desarrollo). Uso: node extras-test.mjs http://ip:8130
import { chromium, devices } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const skipIntro = () => { if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true}'); };
let problems = 0;
const check = (ok, text) => { console.log(ok ? 'ok ' : 'MAL', text); if (!ok) problems++; };
for (const [name, profile] of Object.entries({ pc: { viewport: { width: 1100, height: 700 } }, movil: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } } })) {
  const context = await browser.newContext({ ...profile, acceptDownloads: true });
  await context.addInitScript(skipIntro);
  await context.addInitScript(() => { navigator.canShare = () => false; }); // que en móvil también descargue
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) { problems++; console.log(name, m.text().slice(0, 200)); } });
  page.on('pageerror', (e) => { problems++; console.log(name, e.message); });
  const click = (s) => page.$eval(s, (b) => b.click());
  const wait = () => page.waitForTimeout(2500);
  const shown = () => page.$$eval('nav button', (b) => b.filter((x) => x.checkVisibility()).map((x) => x.id).filter(Boolean).join());
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
  await wait();
  check(await shown() === (name === 'pc' ? 'aerial,time,view3,ridebtn,streets,share,mutebtn,menubtn' : 'aerial,view3,ridebtn,mutebtn,menubtn'), `${name}: botones a la vista: ${await shown()}`);
  check(!(await page.locator('#photobar').isVisible()), `${name}: sin barra de foto al entrar`);
  await page.screenshot({ path: `out/${name}-botones.png`, timeout: 180_000 });
  if (name === 'movil') {
    await click('#menubtn');
    await page.screenshot({ path: `out/${name}-menu.png`, timeout: 180_000 });
    await click('#streets');
    await wait();
    check(await page.locator('#menu[open]').count() === 0 && await page.locator('#streetdlg[open]').count() === 1, `${name}: «Calles» desde el menú`);
    await click('#streetdlg form button');
  }
  await page.mouse.click(300, 300);
  await page.evaluate(() => document.exitPointerLock());
  await wait();
  const level = () => page.evaluate(async () => {
    const { ctx, meter, gain } = window.sound.probe();
    window.sound.ring(12); // larga: se oye aunque la página tarde en responder
    // Varias lecturas: con el dibujo por software el reloj del sonido va a trompicones.
    const data = new Float32Array(meter.fftSize), start = ctx.currentTime;
    let peak = 0;
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 50));
      meter.getFloatTimeDomainData(data);
      peak = Math.max(peak, ...data.map(Math.abs));
    }
    return { state: ctx.state, gain, peak, clock: ctx.currentTime - start };
  });
  const loud = await level();
  check(loud.state === 'running' && loud.peak > 0.01, `${name}: suena (${loud.state}, pico ${loud.peak.toFixed(3)}, reloj ${loud.clock.toFixed(1)} s)`);
  await click('#mutebtn');
  await wait();
  check((await page.textContent('#mutebtn')) === '🔇' && await page.evaluate(() => window.sound.probe().gain) === 0, `${name}: silenciado`);
  await click('#menubtn');
  await click('#photobtn');
  await wait();
  check(await shown() === '' && await page.locator('#photobar').isVisible(), `${name}: el modo foto oculta los botones`);
  await page.screenshot({ path: `out/${name}-modofoto.png`, timeout: 180_000 });
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 180_000 }), click('#shoot')]);
  await download.saveAs(`out/${name}-foto.jpg`);
  check(download.suggestedFilename() === 'lahiguera-3d.jpg', `${name}: se guarda la foto`);
  await click('#photoexit');
  await wait();
  check((await shown()).includes('menubtn'), `${name}: al salir vuelven los botones`);
  check(!(await page.locator('#photobar').isVisible()), `${name}: y desaparece la barra de foto`);
  await context.close();
}
await browser.close();
console.log(`fallos, errores y avisos: ${problems}`);
