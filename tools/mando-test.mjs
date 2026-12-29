// Mando simulado (disposición estándar): andar, mirar, saltar, conducir, menús, mapa y foto. No prueba un mando real.
// Uso: node mando-test.mjs http://ip:8130 [1|2]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321', part = process.argv[3];
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let problems = 0;
const check = (ok, text) => { console.log(ok ? 'ok ' : 'MAL', text); if (!ok) problems++; };
const page = await (await browser.newContext({ viewport: { width: 640, height: 440 } })).newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall|AudioContext/.test(m.text())) { problems++; console.log(m.text().slice(0, 300)); } });
page.on('pageerror', (e) => { problems++; console.log(e.message); });
await page.addInitScript(() => {
  if (!localStorage.getItem('lahiguera-ajustes')) localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"quality":"baja","weather":"despejado","hour":1,"shadows":false}');
  window.nativo = 'getGamepads' in Navigator.prototype;
  const g = { id: 'DualSense (Vendor: 054c)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  window.mando = g;
  navigator.getGamepads = () => [null, g];
});
await page.goto(url);
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
console.log('el navegador ofrece mandos en esta dirección:', await page.evaluate(() => window.nativo && isSecureContext), '(contexto seguro)', await page.evaluate(() => window.nativo));
// Sin dibujar, los fotogramas van a su ritmo real; solo se dibuja para las capturas.
const draw = (on) => page.evaluate((on) => { const r = window.renderer; window.pinta ??= r.render; r.render = on ? window.pinta : () => {}; }, on);
const shot = async (n) => { await draw(true); await page.waitForTimeout(1500); await page.screenshot({ path: `out/${n}.png`, timeout: 120_000 }); await draw(false); };
await draw(false);
await page.evaluate(() => {
  const ev = new Event('gamepadconnected'); ev.gamepad = window.mando; dispatchEvent(ev);
  window.cuadros = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
  window.pulsa = async (b) => { Object.assign(window.mando.buttons[b], { pressed: true, value: 1 }); await window.cuadros(3); Object.assign(window.mando.buttons[b], { pressed: false, value: 0 }); await window.cuadros(3); };
  window.mueve = async (axes, n, b) => { window.mando.axes = axes; if (b !== undefined) Object.assign(window.mando.buttons[b], { pressed: true, value: 1 }); await window.cuadros(n * 3); window.mando.axes = [0, 0, 0, 0]; if (b !== undefined) Object.assign(window.mando.buttons[b], { pressed: false, value: 0 }); await window.cuadros(2); };
});
const press = (b) => page.evaluate((b) => window.pulsa(b), b);
const move = (axes, n, b) => page.evaluate(([a, n, b]) => window.mueve(a, n, b ?? undefined), [axes, n, b]);
const w = () => page.evaluate(() => { const { e, n, yaw, pitch, aerial, ride, speed } = window.walker; return { e, n, yaw, pitch, aerial, ride, speed }; });
const open = () => page.evaluate(() => document.querySelector('dialog[open]')?.id ?? '');
const far = (a, b) => Math.hypot(a.e - b.e, a.n - b.n);
if (part !== '2') {
  check((await page.textContent('#toast')).startsWith('Mando conectado') && (await page.textContent('#help')).includes('✕'), 'avisa y enseña los botones de PlayStation');
  let a = await w(); await move([0.1, -0.1, 0.1, 0], 15); let b = await w();
  check(far(a, b) < 0.01 && a.yaw === b.yaw, 'la holgura de las palancas no mueve nada');
  await move([0, -1, 0, 0], 25); a = await w(); const walk = far(a, b);
  await move([0, -1, 0, 0], 25, 7); b = await w(); const run = far(a, b);
  check(walk > 1 && run > walk * 1.4, `anda ${walk.toFixed(1)} m y corre ${run.toFixed(1)} m`);
  await move([0, 0, 1, 0], 10); a = await w(); check(a.yaw < b.yaw - 0.3, 'mira a la derecha');
  await move([0, 0, 0, -1], 8); b = await w(); check(b.pitch > a.pitch + 0.1, 'mira arriba');
  check(await page.evaluate(async () => { Object.assign(window.mando.buttons[0], { pressed: true, value: 1 }); let top = 0; for (let i = 0; i < 30; i++) { await window.cuadros(1); top = Math.max(top, window.walker.air); } Object.assign(window.mando.buttons[0], { pressed: false, value: 0 }); await window.cuadros(60); return top > 0.1 && window.walker.air === 0; }), 'salta una vez aunque se mantenga');
  await press(3); check(await page.evaluate(() => window.prefs.third), 'tercera persona'); await press(3);
  await press(4); check((await w()).aerial, 'vista aérea'); await press(1); check(!(await w()).aerial, 'y vuelve a pie');
  await press(2); check(await open() === 'garage', 'se abre el garaje');
  await press(13); await press(13); await press(0);
  b = await w(); check(!!b.ride && await open() === '', `elige vehículo: ${b.ride}`);
  await move([0, 0, 0, 0], 40, 7); a = await w(); check(a.speed > 1, `R2 acelera: ${a.speed.toFixed(1)} m/s`);
  await move([0, 0, 0, 0], 25, 6); b = await w(); check(b.speed < a.speed * 0.6, `L2 frena: ${b.speed.toFixed(1)} m/s`);
  await press(2); check(!(await w()).ride, 'se baja');
}
if (part !== '1') {
  await press(9); check(await open() === 'menu', 'Options abre el menú');
  const go = async (sel) => { for (let i = 0; i < 40; i++) { if (await page.evaluate((s) => document.activeElement.matches(s), sel)) return true; await press(13); } return false; };
  check(await go('.drop[aria-label^="Tiempo"]'), 'se llega al tiempo');
  await press(0); await press(13); await press(0);
  check(await page.evaluate(() => window.prefs.weather) !== 'despejado', 'cambia el tiempo en el desplegable');
  await press(0); await press(1);
  check(await open() === 'menu' && await page.isHidden('#menu .options'), '○ cierra el desplegable, no el menú');
  check(await go('[data-pref="volume"]'), 'se llega al volumen');
  const v = await page.evaluate(() => window.prefs.volume); await press(15);
  check(await page.evaluate(() => window.prefs.volume) > v, 'sube el volumen');
  await shot('mando-menu');
  await press(1); const p0 = await w(); check(await open() === '', '○ cierra el menú');
  await press(8); check(await open() === 'mapdlg', 'se abre el mapa');
  await move([0, 0, 0, 0], 30, 7); await move([1, 0, 0, 0], 12);
  await shot('mando-mapa');
  await press(0); check(await open() === '' && far(await w(), p0) > 5, 'viaja al punto de la mira');
  await press(14); check(await open() === 'streetdlg', 'se abren las calles'); await press(13); await press(13); await press(0);
  check(await open() === '', 'y se elige una de la lista');
  await press(12); check(await page.evaluate(() => document.body.classList.contains('photo')), 'modo foto'); await press(1);
  check(await page.evaluate(() => !document.body.classList.contains('photo')), 'sale del modo foto');
}
await browser.close();
console.log(`fallos, errores y avisos: ${problems}`);
