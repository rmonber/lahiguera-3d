// Comprueba que W avanza hacia donde se mira y cómo se desliza junto a las fachadas. Solo en desarrollo.
// Uso: node andar-test.mjs http://ip:8130
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://web:4321';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.walker, null, { timeout: 180_000 });
const res = await page.evaluate(() => {
  const w = window.walker, town = window.town;
  window.renderer.setAnimationLoop(null); // el tiempo lo ponemos nosotros
  const [e0, n0, yaw0] = town.spawn();
  const out = [];
  for (const deg of [0, 2, 5, 10, 20, -5, -20]) {
    Object.assign(w, { e: e0, n: n0, yaw: yaw0 + (deg * Math.PI) / 180 });
    w.keys.clear(); w.keys.add('KeyW');
    let touched = 0, far = 0;
    const fx = -Math.sin(w.yaw), fy = Math.cos(w.yaw);
    for (let i = 0; i < 360; i++) { // 6 s a 60 fps
      const a = w.e, b = w.n;
      w.update(1 / 60);
      const side = (w.e - a) * fy - (w.n - b) * fx; // + = derecha
      if (Math.abs(side) > 1e-4) touched++;
    }
    const de = w.e - e0, dn = w.n - n0;
    out.push({ giro: deg, avance: +(de * fx + dn * fy).toFixed(2), derecha: +(de * fy - dn * fx).toFixed(2), fotogramasDeLado: touched });
  }
  return out;
});
console.table(res);
const jump = await page.evaluate(() => {
  const w = window.walker, [e, n, yaw] = window.town.spawn();
  w.goTo(e, n, yaw); w.jump();
  let top = 0, frames = 0;
  for (; frames < 200; frames++) { w.update(1 / 144); top = Math.max(top, w.air); if (frames && !w.air) break; }
  return { alturaM: +top.toFixed(2), duracionS: +((frames + 1) / 144).toFixed(2), alFinal: w.air };
});
console.log('salto', JSON.stringify(jump));
await browser.close();
